import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getDoctorEarnings } from "@/app/dashboard/doctor/_actions";
import { generatePDFStream } from "@/lib/pdf/generate-pdf";
import { EarningsReportPDF } from "@/lib/pdf/EarningsReportPDF";
import React from "react";

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.userType !== "doctor") {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const data = await getDoctorEarnings();
    const stream = await generatePDFStream(
      React.createElement(EarningsReportPDF, { 
        data, 
        doctorName: session.user.name 
      })
    );

    return new NextResponse(stream as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Earnings_Statement_${new Date().toISOString().split("T")[0]}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Earnings Report PDF Error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
