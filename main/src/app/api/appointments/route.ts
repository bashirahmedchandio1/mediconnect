import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { appointments, consultationPayments, user, doctorProfiles } from "@/lib/db/schema";
import { eq, and, gte, or, desc, asc } from "drizzle-orm";
import { headers } from "next/headers";
import { v4 as uuid } from "uuid";
import { z } from "zod";
import { stripe, getOrCreateStripeCustomer } from "@/lib/stripe";

const CreateAppointmentSchema = z.object({
  doctorId: z.string().min(1),
  scheduledAt: z.string().datetime(),
  type: z.enum(["in-person", "video", "phone"]),
  reasonForVisit: z.string().max(500).optional(),
  durationMinutes: z.number().int().min(15).max(120).optional().default(30),
});

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const upcoming = searchParams.get("upcoming") === "true";
  const patientId = session.user.id;
  const now = new Date();

  const conditions = [eq(appointments.patientId, patientId)];
  if (status) conditions.push(eq(appointments.status, status));
  if (upcoming) {
    conditions.push(gte(appointments.scheduledAt, now));
    conditions.push(
      or(eq(appointments.status, "pending"), eq(appointments.status, "confirmed"))!
    );
  }

  const results = await db
    .select({
      id: appointments.id,
      scheduledAt: appointments.scheduledAt,
      durationMinutes: appointments.durationMinutes,
      type: appointments.type,
      status: appointments.status,
      reasonForVisit: appointments.reasonForVisit,
      notes: appointments.notes,
      meetingUrl: appointments.meetingUrl,
      doctorName: user.name,
      doctorImage: user.image,
      specialty: doctorProfiles.specialty,
    })
    .from(appointments)
    .leftJoin(user, eq(appointments.doctorId, user.id))
    .leftJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
    .where(and(...conditions))
    .orderBy(upcoming ? asc(appointments.scheduledAt) : desc(appointments.scheduledAt));

  return Response.json(results);
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = CreateAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { doctorId, scheduledAt, type, reasonForVisit, durationMinutes } = parsed.data;

  // Check doctor has an active subscription before accepting bookings
  const [doctorProfile] = await db
    .select({ subscriptionStatus: doctorProfiles.subscriptionStatus, consultationFee: doctorProfiles.consultationFee })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, doctorId))
    .limit(1);

  const activeStatuses = ["active", "trialing"];
  if (!doctorProfile || !activeStatuses.includes(doctorProfile.subscriptionStatus ?? "")) {
    return Response.json(
      { error: "This doctor is not currently accepting patients." },
      { status: 409 }
    );
  }

  const id = uuid();
  await db.insert(appointments).values({
    id,
    patientId: session.user.id,
    doctorId,
    scheduledAt: new Date(scheduledAt),
    type,
    reasonForVisit,
    durationMinutes,
    status: "pending_payment",
  });

  const feeInCents = doctorProfile.consultationFee
    ? Math.round(Number(doctorProfile.consultationFee) * 100)
    : 0;

  // Create Stripe checkout session for the consultation fee
  let checkoutUrl: string | null = null;
  if (feeInCents > 0) {
    try {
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
        success_url: `${appUrl}/dashboard/patient/appointments?payment=success&appointmentId=${id}`,
        cancel_url: `${appUrl}/dashboard/patient/appointments?payment=cancelled&appointmentId=${id}`,
        metadata: { appointmentId: id, patientId: session.user.id, type: "consultation" },
      });

      checkoutUrl = checkoutSession.url;

      await db.insert(consultationPayments).values({
        id: uuid(),
        appointmentId: id,
        patientId: session.user.id,
        stripeCustomerId,
        stripeCheckoutSessionId: checkoutSession.id,
        amount: (feeInCents / 100).toFixed(2),
        currency: "usd",
        status: "pending",
      });
    } catch (err) {
      console.error("Failed to create Stripe checkout for appointment:", err);
      // Don't fail the appointment creation — patient can retry payment via /api/payments/consultation/[id]
    }
  }

  return Response.json({
    id,
    status: "pending_payment",
    requiresPayment: true,
    amount: feeInCents,
    currency: "usd",
    checkoutUrl,
  }, { status: 201 });
}
