import Stripe from "stripe";
import { StreamChat } from "stream-chat";
import { db } from "@/lib/db";
import {
  doctorSubscriptions,
  doctorProfiles,
  user,
  appointments,
  consultationPayments,
} from "@/lib/db/schema";
import { eq, and, gte, inArray } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import {
  sendPaymentFailureEmail,
  sendTrialEndingEmail,
  sendSubscriptionCancelledEmail,
  sendConsultationPaymentReceiptEmail,
  sendAppointmentConfirmedEmailToDoctor,
  sendRefundConfirmationEmail,
  sendDoctorCancellationNotificationEmail,
} from "@/lib/email";

// ─── GetStream helper ─────────────────────────────────────────────────────────

/**
 * Creates (or ensures) a Stream messaging channel between doctor and patient
 * so that they can message each other after a consultation is booked.
 * Fails silently if GetStream is not configured.
 */
async function ensureStreamChannel(opts: {
  appointmentId: string;
  doctorId: string;
  doctorName: string;
  patientId: string;
  patientName: string;
}) {
  const apiKey = process.env.GET_STREAM_API_KEY;
  const secret = process.env.GET_STREAM_SECRET;
  if (!apiKey || !secret) return;

  try {
    const serverClient = StreamChat.getInstance(apiKey, secret);

    // Upsert both users so their display names are set in Stream
    await serverClient.upsertUsers([
      { id: opts.doctorId, name: opts.doctorName },
      { id: opts.patientId, name: opts.patientName },
    ]);

    // Channel id is deterministic: sorted so doctor↔patient always maps to same id
    const members = [opts.doctorId, opts.patientId].sort();
    const channelId = `consult-${opts.appointmentId}`;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const channelData: any = {
      members,
      name: `Consultation with Dr. ${opts.doctorName}`,
      created_by_id: opts.doctorId,
    };
    const channel = serverClient.channel("messaging", channelId, channelData);

    await channel.create();
  } catch (err) {
    // Never let a Stream error block the webhook response
    console.error("Failed to create Stream channel:", err);
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * In Stripe API 2026-03-25.dahlia, current_period_start/end were removed from
 * the Subscription object. Approximate the next billing date from billing_cycle_anchor.
 */
function computePeriodEnd(sub: Stripe.Subscription): Date | null {
  const anchor = sub.billing_cycle_anchor;
  if (!anchor) return null;
  const interval = sub.items.data[0]?.price.recurring?.interval;
  const anchorDate = new Date(anchor * 1000);
  const now = Date.now();
  // Find the next anchor date after now
  if (interval === "year") {
    while (anchorDate.getTime() <= now) {
      anchorDate.setFullYear(anchorDate.getFullYear() + 1);
    }
  } else {
    while (anchorDate.getTime() <= now) {
      anchorDate.setMonth(anchorDate.getMonth() + 1);
    }
  }
  return anchorDate;
}

/**
 * In Stripe API 2026-03-25.dahlia, invoice.subscription was moved to
 * invoice.parent?.subscription_details?.subscription
 */
function getInvoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const parent = invoice.parent as { subscription_details?: { subscription?: string | Stripe.Subscription } } | null;
  const sub = parent?.subscription_details?.subscription;
  if (!sub) return null;
  return typeof sub === "string" ? sub : sub.id;
}

function mapStripeStatusToLocal(
  stripeStatus: Stripe.Subscription.Status
): string {
  switch (stripeStatus) {
    case "trialing":     return "trialing";
    case "active":       return "active";
    case "past_due":     return "past_due";
    case "canceled":     return "cancelled";
    case "unpaid":       return "unpaid";
    case "incomplete":   return "past_due";
    case "incomplete_expired": return "cancelled";
    case "paused":       return "past_due";
    default:             return "cancelled";
  }
}

function isSubscriptionActive(status: string): boolean {
  return status === "active" || status === "trialing";
}

async function getDoctorIdFromCustomer(stripeCustomerId: string): Promise<string | null> {
  const [sub] = await db
    .select({ doctorId: doctorSubscriptions.doctorId })
    .from(doctorSubscriptions)
    .where(eq(doctorSubscriptions.stripeCustomerId, stripeCustomerId))
    .limit(1);
  return sub?.doctorId ?? null;
}

async function getDoctorEmailFromId(doctorId: string): Promise<{ email: string; name: string } | null> {
  const [u] = await db
    .select({ email: user.email, name: user.name })
    .from(user)
    .where(eq(user.id, doctorId))
    .limit(1);
  return u ?? null;
}

async function cancelFutureAppointmentsForDoctor(doctorId: string) {
  const now = new Date();
  // Get affected appointments to notify patients
  const affected = await db
    .select({
      id: appointments.id,
      patientId: appointments.patientId,
      scheduledAt: appointments.scheduledAt,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        gte(appointments.scheduledAt, now),
        inArray(appointments.status, ["pending", "pending_payment", "confirmed"])
      )
    );

  if (affected.length > 0) {
    await db
      .update(appointments)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(
        and(
          eq(appointments.doctorId, doctorId),
          gte(appointments.scheduledAt, now),
          inArray(appointments.status, ["pending", "pending_payment", "confirmed"])
        )
      );
    // TODO: notify each affected patient (requires patient email lookup)
    console.log(`Cancelled ${affected.length} future appointments for doctor ${doctorId}`);
  }
}

// ─── Subscription Lifecycle Handlers ────────────────────────────────────────

export async function handleSubscriptionCreated(event: Stripe.Event) {
  const sub = event.data.object as Stripe.Subscription;
  const doctorId = (sub.metadata as Record<string, string>).doctorId;
  if (!doctorId) {
    console.warn("handleSubscriptionCreated: no doctorId in metadata, skipping");
    return;
  }

  // Idempotency: skip if this subscription is already recorded
  const [existing] = await db
    .select({ id: doctorSubscriptions.id })
    .from(doctorSubscriptions)
    .where(eq(doctorSubscriptions.stripeSubscriptionId, sub.id))
    .limit(1);
  if (existing) return;

  const status = mapStripeStatusToLocal(sub.status);
  const interval = (sub.items.data[0]?.price.recurring?.interval === "year") ? "annual" : "monthly";
  // In Stripe API 2026-03-25.dahlia, current_period_start/end were removed.
  // Approximate current period end from billing_cycle_anchor + plan interval.
  const periodEnd = computePeriodEnd(sub);

  await db.insert(doctorSubscriptions).values({
    id: uuid(),
    doctorId,
    stripeCustomerId: sub.customer as string,
    stripeSubscriptionId: sub.id,
    stripePriceId: sub.items.data[0]?.price.id ?? "",
    planInterval: interval,
    status,
    trialEndsAt: sub.trial_end ? new Date(sub.trial_end * 1000) : null,
    currentPeriodStart: null,
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
  });

  if (isSubscriptionActive(status)) {
    await db
      .update(doctorProfiles)
      .set({ subscriptionStatus: status, updatedAt: new Date() })
      .where(eq(doctorProfiles.userId, doctorId));
  }
}

export async function handleSubscriptionUpdated(event: Stripe.Event) {
  const sub = event.data.object as Stripe.Subscription;
  const status = mapStripeStatusToLocal(sub.status);
  const interval = (sub.items.data[0]?.price.recurring?.interval === "year") ? "annual" : "monthly";

  const periodEnd = computePeriodEnd(sub);

  await db
    .update(doctorSubscriptions)
    .set({
      status,
      stripePriceId: sub.items.data[0]?.price.id ?? "",
      planInterval: interval,
      currentPeriodStart: null,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: sub.cancel_at_period_end,
      trialEndsAt: sub.trial_end ? new Date(sub.trial_end * 1000) : null,
      updatedAt: new Date(),
    })
    .where(eq(doctorSubscriptions.stripeSubscriptionId, sub.id));

  const localStatus = (status === "cancelled" || status === "unpaid") ? "suspended" : status;

  const [record] = await db
    .select({ doctorId: doctorSubscriptions.doctorId })
    .from(doctorSubscriptions)
    .where(eq(doctorSubscriptions.stripeSubscriptionId, sub.id))
    .limit(1);

  if (record) {
    await db
      .update(doctorProfiles)
      .set({ subscriptionStatus: localStatus, updatedAt: new Date() })
      .where(eq(doctorProfiles.userId, record.doctorId));

    if (status === "cancelled" || status === "unpaid") {
      await cancelFutureAppointmentsForDoctor(record.doctorId);
    }
  }
}

export async function handleSubscriptionDeleted(event: Stripe.Event) {
  const sub = event.data.object as Stripe.Subscription;

  const [record] = await db
    .select({ doctorId: doctorSubscriptions.doctorId })
    .from(doctorSubscriptions)
    .where(eq(doctorSubscriptions.stripeSubscriptionId, sub.id))
    .limit(1);

  if (!record) return;

  await db
    .update(doctorSubscriptions)
    .set({ status: "cancelled", cancelledAt: new Date(), updatedAt: new Date() })
    .where(eq(doctorSubscriptions.stripeSubscriptionId, sub.id));

  await db
    .update(doctorProfiles)
    .set({ subscriptionStatus: "suspended", updatedAt: new Date() })
    .where(eq(doctorProfiles.userId, record.doctorId));

  await cancelFutureAppointmentsForDoctor(record.doctorId);

  const doctorInfo = await getDoctorEmailFromId(record.doctorId);
  if (doctorInfo) {
    await sendSubscriptionCancelledEmail({ to: doctorInfo.email, name: doctorInfo.name });
  }
}

export async function handleTrialWillEnd(event: Stripe.Event) {
  const sub = event.data.object as Stripe.Subscription;
  const doctorId = await getDoctorIdFromCustomer(sub.customer as string);
  if (!doctorId) return;

  const doctorInfo = await getDoctorEmailFromId(doctorId);
  if (doctorInfo) {
    await sendTrialEndingEmail({ to: doctorInfo.email, name: doctorInfo.name });
  }
}

export async function handleInvoicePaymentSucceeded(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice;
  const subscriptionId = getInvoiceSubscriptionId(invoice);
  if (!subscriptionId) return;

  const [record] = await db
    .select({ doctorId: doctorSubscriptions.doctorId, status: doctorSubscriptions.status })
    .from(doctorSubscriptions)
    .where(eq(doctorSubscriptions.stripeSubscriptionId, subscriptionId))
    .limit(1);

  if (!record) return;

  await db
    .update(doctorSubscriptions)
    .set({ status: "active", updatedAt: new Date() })
    .where(eq(doctorSubscriptions.stripeSubscriptionId, subscriptionId));

  await db
    .update(doctorProfiles)
    .set({ subscriptionStatus: "active", updatedAt: new Date() })
    .where(eq(doctorProfiles.userId, record.doctorId));
}

export async function handleInvoicePaymentFailed(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice;
  const subscriptionId = getInvoiceSubscriptionId(invoice);
  if (!subscriptionId) return;

  const [record] = await db
    .select({ doctorId: doctorSubscriptions.doctorId })
    .from(doctorSubscriptions)
    .where(eq(doctorSubscriptions.stripeSubscriptionId, subscriptionId))
    .limit(1);

  if (!record) return;

  await db
    .update(doctorSubscriptions)
    .set({ status: "past_due", updatedAt: new Date() })
    .where(eq(doctorSubscriptions.stripeSubscriptionId, subscriptionId));

  await db
    .update(doctorProfiles)
    .set({ subscriptionStatus: "past_due", updatedAt: new Date() })
    .where(eq(doctorProfiles.userId, record.doctorId));

  const doctorInfo = await getDoctorEmailFromId(record.doctorId);
  if (doctorInfo) {
    await sendPaymentFailureEmail({ to: doctorInfo.email, name: doctorInfo.name });
  }
}

// ─── Consultation Payment Handlers ──────────────────────────────────────────

export async function handleCheckoutCompleted(event: Stripe.Event) {
  const session = event.data.object as Stripe.Checkout.Session;

  if (session.mode === "subscription") {
    // Backup: ensure subscription record exists (in case customer.subscription.created was delayed)
    const doctorId = (session.metadata as Record<string, string>)?.doctorId;
    if (doctorId && session.subscription) {
      const [existing] = await db
        .select({ id: doctorSubscriptions.id })
        .from(doctorSubscriptions)
        .where(eq(doctorSubscriptions.stripeSubscriptionId, session.subscription as string))
        .limit(1);
      if (!existing) {
        console.log(`handleCheckoutCompleted: subscription record not yet created for ${session.subscription}, will be created by subscription.created event`);
      }
    }
    return;
  }

  if (session.mode === "payment") {
    const appointmentId = (session.metadata as Record<string, string>)?.appointmentId;
    if (!appointmentId) {
      console.warn("handleCheckoutCompleted: no appointmentId in metadata");
      return;
    }

    // Idempotency: skip if already succeeded
    const [payment] = await db
      .select()
      .from(consultationPayments)
      .where(eq(consultationPayments.appointmentId, appointmentId))
      .limit(1);

    if (!payment || payment.status === "succeeded") return;

    await db
      .update(consultationPayments)
      .set({
        status: "succeeded",
        stripePaymentIntentId: session.payment_intent as string,
        updatedAt: new Date(),
      })
      .where(eq(consultationPayments.appointmentId, appointmentId));

    await db
      .update(appointments)
      .set({ status: "confirmed", updatedAt: new Date() })
      .where(eq(appointments.id, appointmentId));

    // Send confirmation emails
    const [appt] = await db
      .select({
        patientId: appointments.patientId,
        doctorId: appointments.doctorId,
        scheduledAt: appointments.scheduledAt,
        type: appointments.type,
      })
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (appt) {
      const [patientInfo] = await db
        .select({ email: user.email, name: user.name })
        .from(user)
        .where(eq(user.id, appt.patientId))
        .limit(1);

      const [doctorInfo] = await db
        .select({ email: user.email, name: user.name })
        .from(user)
        .where(eq(user.id, appt.doctorId))
        .limit(1);

      if (patientInfo) {
        await sendConsultationPaymentReceiptEmail({
          to: patientInfo.email,
          patientName: patientInfo.name,
          appointmentId,
          scheduledAt: appt.scheduledAt,
          amount: Number(payment.amount),
          currency: payment.currency,
        });
      }
      if (doctorInfo) {
        await sendAppointmentConfirmedEmailToDoctor({
          to: doctorInfo.email,
          doctorName: doctorInfo.name,
          patientName: patientInfo?.name ?? "A patient",
          appointmentId,
          scheduledAt: appt.scheduledAt,
          appointmentType: appt.type,
        });
      }

      // Create a Stream messaging channel between doctor and patient
      if (patientInfo && doctorInfo) {
        await ensureStreamChannel({
          appointmentId,
          doctorId: appt.doctorId,
          doctorName: doctorInfo.name,
          patientId: appt.patientId,
          patientName: patientInfo.name,
        });
      }
    }
  }
}

export async function handleCheckoutExpired(event: Stripe.Event) {
  const session = event.data.object as Stripe.Checkout.Session;
  if (session.mode !== "payment") return;

  const appointmentId = (session.metadata as Record<string, string>)?.appointmentId;
  if (!appointmentId) return;

  // Idempotency: only update if still pending
  const [payment] = await db
    .select({ status: consultationPayments.status })
    .from(consultationPayments)
    .where(eq(consultationPayments.appointmentId, appointmentId))
    .limit(1);

  if (!payment || payment.status !== "pending") return;

  await db
    .update(consultationPayments)
    .set({ status: "failed", updatedAt: new Date() })
    .where(eq(consultationPayments.appointmentId, appointmentId));

  await db
    .update(appointments)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(appointments.id, appointmentId));
}

// ─── Refund Handler ──────────────────────────────────────────────────────────

export async function handleRefundUpdated(event: Stripe.Event) {
  const refund = event.data.object as Stripe.Refund;

  const [payment] = await db
    .select()
    .from(consultationPayments)
    .where(eq(consultationPayments.stripeRefundId, refund.id))
    .limit(1);

  if (!payment) return;

  if (refund.status === "succeeded") {
    await db
      .update(consultationPayments)
      .set({ status: "refunded", refundedAt: new Date(), updatedAt: new Date() })
      .where(eq(consultationPayments.id, payment.id));

    const [patientInfo] = await db
      .select({ email: user.email, name: user.name })
      .from(user)
      .where(eq(user.id, payment.patientId))
      .limit(1);

    const [appt] = await db
      .select({ scheduledAt: appointments.scheduledAt })
      .from(appointments)
      .where(eq(appointments.id, payment.appointmentId))
      .limit(1);

    if (patientInfo && appt) {
      await sendRefundConfirmationEmail({
        to: patientInfo.email,
        patientName: patientInfo.name,
        appointmentId: payment.appointmentId,
        scheduledAt: appt.scheduledAt,
        refundAmount: Number(payment.refundAmount ?? payment.amount),
        currency: payment.currency,
      });
    }
  } else if (refund.status === "failed") {
    console.error(`Refund ${refund.id} failed — manual review required for appointment ${payment.appointmentId}`);
  }
}
