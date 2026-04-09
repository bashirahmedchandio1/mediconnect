import { NextResponse } from "next/server";
import { getAllPatients } from "@/app/dashboard/admin/_actions";
import { generatePDFStream } from "@/lib/pdf/generate-pdf";
import { PatientReportPDF } from "@/lib/pdf/PatientReportPDF";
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
    
    // In a real app we'd fetch a single patient. Here we reuse getAllPatients array
    const patients = await getAllPatients();
    const patient = patients.find((p: any) => p.userId === id);

    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    // Log the PDF export action
    await db.insert(auditLogs).values({
      id: uuid(),
      userId: session.user.id,
      action: "export",
      resource: "patient_profile_pdf",
      resourceId: id,
      details: `Generated PDF report for patient ${patient.email}`,
    });

    const stream = await generatePDFStream(PatientReportPDF({ patient }));

    return new Response(stream as unknown as ReadableStream, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="patient-report-${id}.pdf"`,
      },
    });
  } catch (err: any) {
    console.error("PDF generation failed:", err);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
