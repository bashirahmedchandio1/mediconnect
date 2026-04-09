import { requireAdmin, requireDoctor } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { consultationPayments, appointments } from "@/lib/db/schema";
import { stripe } from "@/lib/stripe";
import { RefundRequestSchema } from "@/lib/validations/stripe";
import { eq } from "drizzle-orm";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ appointmentId: string }> }
) {
  // Allow doctor (self-cancellation) or admin override
  const doctorSession = await requireDoctor();
  const adminSession = doctorSession ? null : await requireAdmin();
  if (!doctorSession && !adminSession) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { appointmentId } = await params;

  const body = await request.json();
  const parsed = RefundRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { reason } = parsed.data;

  // Find the payment record
  const [payment] = await db
    .select()
    .from(consultationPayments)
    .where(eq(consultationPayments.appointmentId, appointmentId))
    .limit(1);

  if (!payment) {
    return Response.json({ error: "No payment found for this appointment" }, { status: 404 });
  }

  if (payment.status === "refunded") {
    return Response.json({ error: "Already refunded" }, { status: 400 });
  }

  if (payment.status !== "succeeded") {
    return Response.json({ error: "Payment is not in a refundable state" }, { status: 400 });
  }

  // Patient cancellation: enforce 24-hour window
  if (reason === "patient_cancelled") {
    const [appt] = await db
      .select({ scheduledAt: appointments.scheduledAt })
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (appt) {
      const hoursUntilAppointment = (appt.scheduledAt.getTime() - Date.now()) / (1000 * 60 * 60);
      if (hoursUntilAppointment < 24) {
        return Response.json(
          { error: "Cancellations within 24 hours of the appointment are non-refundable per our policy." },
          { status: 422 }
        );
      }
    }
  }

  if (!payment.stripePaymentIntentId) {
    return Response.json({ error: "No payment intent on record — cannot refund" }, { status: 400 });
  }

  const refund = await stripe.refunds.create({
    payment_intent: payment.stripePaymentIntentId,
    metadata: { appointmentId, reason },
  });

  // Update payment record with refund info (status will be confirmed via webhook)
  await db
    .update(consultationPayments)
    .set({
      refundAmount: payment.amount,
      refundReason: reason,
      stripeRefundId: refund.id,
      updatedAt: new Date(),
    })
    .where(eq(consultationPayments.id, payment.id));

  return Response.json({
    refundId: refund.id,
    refundAmount: refund.amount,
    status: refund.status,
  });
}
