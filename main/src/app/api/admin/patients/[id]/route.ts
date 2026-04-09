import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { user, appointments, prescriptions, healthRecords, auditLogs } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;

    const [patient] = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.image,
        banned: user.banned,
        banReason: user.banReason,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(eq(user.id, id));

    if (!patient || !patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    // Fetch counts in parallel
    const [appointmentCount, activePrescriptionCount, healthRecordCount] = await Promise.all([
      db
        .select({ count: sql<number>`CAST(COUNT(*) AS INT)` })
        .from(appointments)
        .where(eq(appointments.patientId, id)),
      db
        .select({ count: sql<number>`CAST(COUNT(*) AS INT)` })
        .from(prescriptions)
        .where(
          sql`${prescriptions.patientId} = ${id} AND ${prescriptions.status} = 'active'`
        ),
      db
        .select({ count: sql<number>`CAST(COUNT(*) AS INT)` })
        .from(healthRecords)
        .where(eq(healthRecords.patientId, id)),
    ]);

    // Write HIPAA audit log
    await db.insert(auditLogs).values({
      id: uuid(),
      userId: session.user.id,
      action: "view",
      resource: "patient_detail",
      resourceId: id,
      details: "Admin viewed patient detail",
    });

    return NextResponse.json({
      ...patient,
      totalAppointments: appointmentCount[0]?.count ?? 0,
      activePrescriptions: activePrescriptionCount[0]?.count ?? 0,
      totalHealthRecords: healthRecordCount[0]?.count ?? 0,
    });
  } catch (err: any) {
    console.error("Error fetching patient detail:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
