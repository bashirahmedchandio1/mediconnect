import { requirePatient } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { appointments, consultationPayments, doctorProfiles, user } from "@/lib/db/schema";
import { stripe, getOrCreateStripeCustomer } from "@/lib/stripe";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ appointmentId: string }> }
) {
  const session = await requirePatient();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { appointmentId } = await params;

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

  if (!appt) {
    return Response.json({ error: "Appointment not found" }, { status: 404 });
  }
  if (appt.patientId !== session.user.id) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  if (appt.status !== "pending_payment") {
    return Response.json({ error: "Appointment is not awaiting payment" }, { status: 400 });
  }

  // Check no existing succeeded payment
  const [existingPayment] = await db
    .select({ id: consultationPayments.id, status: consultationPayments.status })
    .from(consultationPayments)
    .where(eq(consultationPayments.appointmentId, appointmentId))
    .limit(1);

  if (existingPayment?.status === "succeeded") {
    return Response.json({ error: "Appointment already paid" }, { status: 400 });
  }

  // Get consultation fee
  const [profile] = await db
    .select({ consultationFee: doctorProfiles.consultationFee })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, appt.doctorId))
    .limit(1);

  const feeInCents = profile?.consultationFee
    ? Math.round(Number(profile.consultationFee) * 100)
    : 0;

  if (feeInCents <= 0) {
    return Response.json({ error: "Consultation fee not configured" }, { status: 422 });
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

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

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

  return Response.json({
    checkoutUrl: checkoutSession.url,
    paymentId: existingPayment?.id ?? paymentId,
  });
}
