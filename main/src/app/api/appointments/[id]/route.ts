import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { appointments, consultationPayments, user, doctorProfiles } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { stripe } from "@/lib/stripe";

const UpdateAppointmentSchema = z.object({
  status: z.enum(["pending", "confirmed", "completed", "cancelled", "no-show"]).optional(),
  scheduledAt: z.string().datetime().optional(),
}).refine((d) => d.status !== undefined || d.scheduledAt !== undefined, {
  message: "At least one of status or scheduledAt is required",
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const [result] = await db
    .select({
      id: appointments.id,
      scheduledAt: appointments.scheduledAt,
      durationMinutes: appointments.durationMinutes,
      type: appointments.type,
      status: appointments.status,
      reasonForVisit: appointments.reasonForVisit,
      notes: appointments.notes,
      meetingUrl: appointments.meetingUrl,
      doctorId: appointments.doctorId,
      doctorName: user.name,
      doctorImage: user.image,
      specialty: doctorProfiles.specialty,
      createdAt: appointments.createdAt,
    })
    .from(appointments)
    .leftJoin(user, eq(appointments.doctorId, user.id))
    .leftJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
    .where(
      and(eq(appointments.id, id), eq(appointments.patientId, session.user.id))
    );

  if (!result) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(result);
}

async function triggerRefundIfEligible(
  appointmentId: string,
  reason: "doctor_cancelled" | "patient_cancelled"
): Promise<void> {
  const [payment] = await db
    .select()
    .from(consultationPayments)
    .where(eq(consultationPayments.appointmentId, appointmentId))
    .limit(1);

  if (!payment || payment.status !== "succeeded" || !payment.stripePaymentIntentId) return;

  // Patient cancellation: only refund if > 24 hours before appointment
  if (reason === "patient_cancelled") {
    const [appt] = await db
      .select({ scheduledAt: appointments.scheduledAt })
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (appt) {
      const hoursUntil = (appt.scheduledAt.getTime() - Date.now()) / (1000 * 60 * 60);
      if (hoursUntil < 24) return; // No refund within 24-hour window
    }
  }

  try {
    const refund = await stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      metadata: { appointmentId, reason },
    });

    await db
      .update(consultationPayments)
      .set({
        refundAmount: payment.amount,
        refundReason: reason,
        stripeRefundId: refund.id,
        updatedAt: new Date(),
      })
      .where(eq(consultationPayments.id, payment.id));
  } catch (err) {
    console.error(`Failed to issue refund for appointment ${appointmentId}:`, err);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const parsed = UpdateAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { status, scheduledAt } = parsed.data;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (status) updates.status = status;
  if (scheduledAt) updates.scheduledAt = new Date(scheduledAt);

  // Trigger refund when doctor cancels a confirmed/paid appointment
  if (status === "cancelled") {
    const userType = (session.user as { userType?: string }).userType;
    const reason = userType === "doctor" ? "doctor_cancelled" : "patient_cancelled";
    await triggerRefundIfEligible(id, reason);
  }

  await db
    .update(appointments)
    .set(updates)
    .where(
      and(eq(appointments.id, id), eq(appointments.patientId, session.user.id))
    );

  return Response.json({ success: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  // T040: trigger refund for patient cancellation (24h window enforced inside)
  await triggerRefundIfEligible(id, "patient_cancelled");

  await db
    .update(appointments)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(
      and(eq(appointments.id, id), eq(appointments.patientId, session.user.id))
    );

  return Response.json({ success: true });
}
