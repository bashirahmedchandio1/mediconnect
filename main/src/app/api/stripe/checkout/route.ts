import { requireDoctor, requirePatient } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { doctorSubscriptions, consultationPayments, appointments, doctorProfiles, user } from "@/lib/db/schema";
import { stripe, getOrCreateStripeCustomer } from "@/lib/stripe";
import { CreateCheckoutSessionSchema } from "@/lib/validations/stripe";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = CreateCheckoutSessionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

  // ── Doctor subscription checkout ──────────────────────────────────────────
  if (parsed.data.type === "subscription") {
    const session = await requireDoctor();
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [doctorUser] = await db
      .select({ stripeCustomerId: user.stripeCustomerId, email: user.email, name: user.name })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);

    const stripeCustomerId = await getOrCreateStripeCustomer({
      userId: session.user.id,
      email: doctorUser.email,
      name: doctorUser.name,
      existingCustomerId: doctorUser.stripeCustomerId,
    });

    // Persist the new customer ID if just created
    if (!doctorUser.stripeCustomerId) {
      await db
        .update(user)
        .set({ stripeCustomerId, updatedAt: new Date() })
        .where(eq(user.id, session.user.id));
    }

    // Determine if this is a first-time subscriber (grant trial only once)
    const [existingSub] = await db
      .select({ id: doctorSubscriptions.id })
      .from(doctorSubscriptions)
      .where(eq(doctorSubscriptions.doctorId, session.user.id))
      .limit(1);

    const isFirstTimeSubscriber = !existingSub;

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: stripeCustomerId,
      line_items: [{ price: parsed.data.priceId, quantity: 1 }],
      success_url: `${appUrl}/dashboard/doctor/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/dashboard/doctor/billing`,
      subscription_data: {
        trial_period_days: isFirstTimeSubscriber ? 14 : undefined,
        metadata: { doctorId: session.user.id },
      },
      allow_promotion_codes: true,
      metadata: { doctorId: session.user.id, type: "subscription" },
    });

    return Response.json({ url: checkoutSession.url });
  }

  // ── Patient consultation payment checkout ─────────────────────────────────
  if (parsed.data.type === "consultation") {
    const session = await requirePatient();
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { appointmentId } = parsed.data;

    // Verify appointment belongs to this patient
    const [appt] = await db
      .select({
        id: appointments.id,
        patientId: appointments.patientId,
        doctorId: appointments.doctorId,
        status: appointments.status,
      })
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (!appt || appt.patientId !== session.user.id) {
      return Response.json({ error: "Appointment not found" }, { status: 404 });
    }
    if (appt.status !== "pending_payment") {
      return Response.json({ error: "Appointment is not awaiting payment" }, { status: 409 });
    }

    // Check no existing payment for this appointment
    const [existingPayment] = await db
      .select({ id: consultationPayments.id, status: consultationPayments.status })
      .from(consultationPayments)
      .where(eq(consultationPayments.appointmentId, appointmentId))
      .limit(1);

    if (existingPayment && existingPayment.status === "succeeded") {
      return Response.json({ error: "Appointment already paid" }, { status: 409 });
    }

    // Get consultation fee from doctor profile
    const [profile] = await db
      .select({ consultationFee: doctorProfiles.consultationFee })
      .from(doctorProfiles)
      .where(eq(doctorProfiles.userId, appt.doctorId))
      .limit(1);

    const feeInCents = profile?.consultationFee
      ? Math.round(Number(profile.consultationFee) * 100)
      : 0;

    if (feeInCents <= 0) {
      return Response.json({ error: "Consultation fee not set for this doctor" }, { status: 422 });
    }

    // Get/create Stripe Customer for patient
    const [patientUser] = await db
      .select({ stripeCustomerId: user.stripeCustomerId, email: user.email, name: user.name })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);

    const stripeCustomerId = await getOrCreateStripeCustomer({
      userId: session.user.id,
      email: patientUser.email,
      name: patientUser.name,
      existingCustomerId: patientUser.stripeCustomerId,
    });

    if (!patientUser.stripeCustomerId) {
      await db
        .update(user)
        .set({ stripeCustomerId, updatedAt: new Date() })
        .where(eq(user.id, session.user.id));
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer: stripeCustomerId,
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: feeInCents,
            product_data: { name: "MediConnect Consultation" },
          },
          quantity: 1,
        },
      ],
      success_url: `${appUrl}/dashboard/patient/appointments?payment=success&appointmentId=${appointmentId}`,
      cancel_url: `${appUrl}/dashboard/patient/appointments?payment=cancelled&appointmentId=${appointmentId}`,
      metadata: { appointmentId, patientId: session.user.id, type: "consultation" },
    });

    // Create consultation_payment record in pending state
    const paymentId = uuid();
    if (existingPayment) {
      await db
        .update(consultationPayments)
        .set({
          stripeCheckoutSessionId: checkoutSession.id,
          stripeCustomerId,
          status: "pending",
          updatedAt: new Date(),
        })
        .where(eq(consultationPayments.id, existingPayment.id));
    } else {
      await db.insert(consultationPayments).values({
        id: paymentId,
        appointmentId,
        patientId: session.user.id,
        stripeCustomerId,
        stripeCheckoutSessionId: checkoutSession.id,
        amount: (feeInCents / 100).toFixed(2),
        currency: "usd",
        status: "pending",
      });
    }

    return Response.json({ url: checkoutSession.url, paymentId: existingPayment?.id ?? paymentId });
  }
}
