import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { user, doctorProfiles, appointments } from "@/lib/db/schema";
import { eq, sql, desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Total revenue: sum of consultationFee for completed appointments
    const [totalRevenueResult] = await db
      .select({
        total: sql<number>`COALESCE(SUM(CAST(${doctorProfiles.consultationFee} AS NUMERIC)), 0)`,
      })
      .from(appointments)
      .leftJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
      .where(eq(appointments.status, "completed"));

    // Monthly revenue for the last 12 months
    const monthlyRevenue = await db
      .select({
        month: sql<string>`TO_CHAR(${appointments.scheduledAt}, 'YYYY-MM')`,
        revenue: sql<number>`COALESCE(SUM(CAST(${doctorProfiles.consultationFee} AS NUMERIC)), 0)`,
      })
      .from(appointments)
      .leftJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
      .where(
        sql`${appointments.status} = 'completed'
          AND ${appointments.scheduledAt} >= NOW() - INTERVAL '12 months'`
      )
      .groupBy(sql`TO_CHAR(${appointments.scheduledAt}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${appointments.scheduledAt}, 'YYYY-MM')`);

    // Top 5 doctors by total earned (completed appointments)
    const topDoctors = await db
      .select({
        doctorId: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.image,
        specialty: doctorProfiles.specialty,
        consultationFee: doctorProfiles.consultationFee,
        totalEarned: sql<number>`COALESCE(SUM(CAST(${doctorProfiles.consultationFee} AS NUMERIC)), 0)`,
        completedAppointments: sql<number>`CAST(COUNT(*) AS INT)`,
      })
      .from(appointments)
      .leftJoin(user, eq(appointments.doctorId, user.id))
      .leftJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
      .where(eq(appointments.status, "completed"))
      .groupBy(
        user.id,
        user.name,
        user.email,
        user.image,
        doctorProfiles.specialty,
        doctorProfiles.consultationFee
      )
      .orderBy(
        desc(
          sql`COALESCE(SUM(CAST(${doctorProfiles.consultationFee} AS NUMERIC)), 0)`
        )
      )
      .limit(5);

    // Format monthly revenue for charts
    const formattedMonthly = monthlyRevenue.map((row) => ({
      month: new Date(row.month + "-01").toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
      revenue: Number(row.revenue),
    }));

    return NextResponse.json({
      totalRevenue: Number(totalRevenueResult?.total ?? 0),
      monthlyRevenue: formattedMonthly,
      topDoctors: topDoctors.map((d) => ({
        ...d,
        totalEarned: Number(d.totalEarned),
        consultationFee: Number(d.consultationFee),
      })),
    });
  } catch (err: any) {
    console.error("Error fetching revenue data:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
