import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { prescriptions, user } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { headers } from "next/headers";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  const conditions = [eq(prescriptions.patientId, session.user.id)];
  if (status) conditions.push(eq(prescriptions.status, status));

  const results = await db
    .select({
      id: prescriptions.id,
      medicationName: prescriptions.medicationName,
      dosage: prescriptions.dosage,
      frequency: prescriptions.frequency,
      duration: prescriptions.duration,
      instructions: prescriptions.instructions,
      refillsAllowed: prescriptions.refillsAllowed,
      refillsUsed: prescriptions.refillsUsed,
      issuedAt: prescriptions.issuedAt,
      expiresAt: prescriptions.expiresAt,
      status: prescriptions.status,
      doctorName: user.name,
    })
    .from(prescriptions)
    .leftJoin(user, eq(prescriptions.doctorId, user.id))
    .where(and(...conditions))
    .orderBy(desc(prescriptions.issuedAt));

  return Response.json(results);
}
