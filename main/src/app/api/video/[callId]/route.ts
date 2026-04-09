import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { appointments } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { headers } from "next/headers";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ callId: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { callId } = await params;

  // callId is the appointment ID
  const [appointment] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.id, callId),
        eq(appointments.patientId, session.user.id)
      )
    );

  if (!appointment) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({
    callId,
    appointmentId: appointment.id,
    type: appointment.type,
    status: appointment.status,
    scheduledAt: appointment.scheduledAt,
  });
}
