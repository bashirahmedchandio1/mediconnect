import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { user, appointments, doctorProfiles, supportTickets, auditLogs } from "@/lib/db/schema";
import { eq, gte, lte, count, sql } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { generatePDFStream } from "@/lib/pdf/generate-pdf";
import { PlatformReportPDF } from "@/lib/pdf/PlatformReportPDF";

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const fromDate = from ? new Date(from) : (() => { const d = new Date(); d.setDate(d.getDate() - 30); return d; })();
    const toDate = to ? new Date(to) : new Date();

    const [patientsCount] = await db
      .select({ count: count() })
      .from(user)
      .where(eq(user.userType, "patient"));

    const [doctorsCount] = await db
      .select({ count: count() })
      .from(user)
      .where(eq(user.userType, "doctor"));

    const [apptsCount] = await db
      .select({ count: count() })
      .from(appointments)
      .where(
        sql`${appointments.scheduledAt} >= ${fromDate} AND ${appointments.scheduledAt} <= ${toDate}`
      );

    const [completedCount] = await db
      .select({ count: count() })
      .from(appointments)
      .where(
        sql`${appointments.status} = 'completed' AND ${appointments.scheduledAt} >= ${fromDate} AND ${appointments.scheduledAt} <= ${toDate}`
      );

    const [revenueRow] = await db
      .select({
        total: sql<number>`COALESCE(SUM(CAST(${doctorProfiles.consultationFee} AS DECIMAL)), 0)`,
      })
      .from(appointments)
      .innerJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
      .where(
        sql`${appointments.status} = 'completed' AND ${appointments.scheduledAt} >= ${fromDate} AND ${appointments.scheduledAt} <= ${toDate}`
      );

    const [ticketsCount] = await db
      .select({ count: count() })
      .from(supportTickets)
      .where(
        sql`${supportTickets.createdAt} >= ${fromDate} AND ${supportTickets.createdAt} <= ${toDate}`
      );

    const period = `${fromDate.toLocaleDateString()} – ${toDate.toLocaleDateString()}`;

    const data = {
      patients: Number(patientsCount?.count ?? 0),
      doctors: Number(doctorsCount?.count ?? 0),
      appointments: Number(apptsCount?.count ?? 0),
      consultations: Number(completedCount?.count ?? 0),
      totalRevenue: Number(revenueRow?.total ?? 0),
      supportTickets: Number(ticketsCount?.count ?? 0),
      period,
    };

    // Audit log
    await db.insert(auditLogs).values({
      id: uuid(),
      userId: session.user.id,
      action: "export",
      resource: "platform_report_pdf",
      resourceId: null,
      details: `Generated platform summary PDF for period ${period}`,
    });

    const stream = await generatePDFStream(PlatformReportPDF({ data }));

    return new Response(stream as unknown as ReadableStream, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="platform-report-${Date.now()}.pdf"`,
      },
    });
  } catch (err: any) {
    console.error("Platform PDF generation failed:", err);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
