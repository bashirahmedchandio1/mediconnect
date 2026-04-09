import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getDoctorVerificationDetail } from "@/app/dashboard/admin/_actions";
import { generatePDFStream } from "@/lib/pdf/generate-pdf";
import { DoctorReportPDF } from "@/lib/pdf/DoctorReportPDF";
import React from "react";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { id } = await context.params;

  try {
    const { profile } = await getDoctorVerificationDetail(id);
    if (!profile) return new NextResponse("Doctor Not Found", { status: 404 });

    const stream = await generatePDFStream(React.createElement(DoctorReportPDF, { profile }));

    return new NextResponse(stream as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Doctor_Report_${profile.name || id}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Doctor Report PDF Error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
