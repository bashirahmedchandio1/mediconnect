import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { sql } from "drizzle-orm";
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

    // Group registrations by date, split by userType
    const data = await db
      .select({
        date: sql<string>`TO_CHAR(${user.createdAt}, 'YYYY-MM-DD')`,
        patients: sql<number>`CAST(SUM(CASE WHEN ${user.userType} = 'patient' THEN 1 ELSE 0 END) AS INT)`,
        doctors: sql<number>`CAST(SUM(CASE WHEN ${user.userType} = 'doctor' THEN 1 ELSE 0 END) AS INT)`,
      })
      .from(user)
      .where(
        sql`${user.createdAt} >= NOW() - INTERVAL '${days} days'`
      )
      .groupBy(sql`TO_CHAR(${user.createdAt}, 'YYYY-MM-DD')`)
      .orderBy(sql`TO_CHAR(${user.createdAt}, 'YYYY-MM-DD')`);

    const formattedData = data.map((d) => ({
      name: new Date(d.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      patients: d.patients,
      doctors: d.doctors,
    }));

    return NextResponse.json(formattedData);
  } catch (err: any) {
    console.error("Error fetching user growth analytics:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
