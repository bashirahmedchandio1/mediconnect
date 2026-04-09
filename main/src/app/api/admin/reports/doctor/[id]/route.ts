import { NextResponse } from "next/server";
import { getDoctorVerificationDetail } from "@/app/dashboard/admin/_actions";
import { generatePDFStream } from "@/lib/pdf/generate-pdf";
import { DoctorReportPDF } from "@/lib/pdf/DoctorReportPDF";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";
import { v4 as uuid } from "uuid";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;
    const { profile } = await getDoctorVerificationDetail(id);

    if (!profile) {
      return NextResponse.json({ error: "Doctor not found" }, { status: 404 });
    }

    // Log the PDF export action
    await db.insert(auditLogs).values({
      id: uuid(),
      userId: session.user.id,
      action: "export",
      resource: "doctor_profile_pdf",
      resourceId: id,
      details: `Generated PDF report for doctor ${profile.email}`,
    });

    const stream = await generatePDFStream(DoctorReportPDF({ profile }));

    return new Response(stream as unknown as ReadableStream, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="doctor-report-${id}.pdf"`,
      },
    });
  } catch (err: any) {
    console.error("PDF generation failed:", err);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
