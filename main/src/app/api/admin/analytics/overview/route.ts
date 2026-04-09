import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { user, appointments, consultations, crmLeads } from "@/lib/db/schema";
import { sql, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Parallel queries for fast dashboard loading
    const [
      totalDoctors,
      totalPatients,
      totalAppointments,
      totalConsultations,
      activeLeads
    ] = await Promise.all([
      db.select({ count: sql<number>`CAST(COUNT(*) AS INT)` }).from(user).where(eq(user.userType, "doctor")),
      db.select({ count: sql<number>`CAST(COUNT(*) AS INT)` }).from(user).where(eq(user.userType, "patient")),
      db.select({ count: sql<number>`CAST(COUNT(*) AS INT)` }).from(appointments),
      db.select({ count: sql<number>`CAST(COUNT(*) AS INT)` }).from(consultations),
      db.select({ count: sql<number>`CAST(COUNT(*) AS INT)` }).from(crmLeads).where(eq(crmLeads.status, "new")),
    ]);

    return NextResponse.json({
      doctors: totalDoctors[0].count,
      patients: totalPatients[0].count,
      appointments: totalAppointments[0].count,
      consultations: totalConsultations[0].count,
      activeLeads: activeLeads[0].count,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
