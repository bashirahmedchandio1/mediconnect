import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appointments, doctorProfiles } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "30d"; // '7d', '30d', '90d'

    let days = 30;
    if (range === "7d") days = 7;
    if (range === "90d") days = 90;

    const data = await db
      .select({
        date: sql<string>`TO_CHAR(${appointments.scheduledAt}, 'YYYY-MM-DD')`,
        revenue: sql<number>`COALESCE(SUM(CAST(${doctorProfiles.consultationFee} AS NUMERIC)), 0)`,
      })
      .from(appointments)
      .leftJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
      .where(
        sql`${appointments.status} = 'completed'
          AND ${appointments.scheduledAt} >= NOW() - (${days} * INTERVAL '1 day')`
      )
      .groupBy(sql`TO_CHAR(${appointments.scheduledAt}, 'YYYY-MM-DD')`)
      .orderBy(sql`TO_CHAR(${appointments.scheduledAt}, 'YYYY-MM-DD')`);

    const formattedData = data.map((d) => ({
      name: new Date(d.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      revenue: Number(d.revenue),
    }));

    return NextResponse.json(formattedData);
  } catch (err: any) {
    console.error("Error fetching revenue analytics:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
