import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appointments } from "@/lib/db/schema";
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

    // Group by Date 
    const data = await db.select({
      date: sql<string>`TO_CHAR(${appointments.scheduledAt}, 'YYYY-MM-DD')`,
      volume: sql<number>`CAST(COUNT(*) AS INT)`,
    })
    .from(appointments)
    .where(sql`${appointments.scheduledAt} >= NOW() - INTERVAL '${days} days'`)
    .groupBy(sql`TO_CHAR(${appointments.scheduledAt}, 'YYYY-MM-DD')`)
    .orderBy(sql`TO_CHAR(${appointments.scheduledAt}, 'YYYY-MM-DD')`);

    // Format for charts (fill missing days if needed, but keeping it simple here)
    const formattedData = data.map(d => ({
      name: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      volume: d.volume,
    }));

    return NextResponse.json(formattedData);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
