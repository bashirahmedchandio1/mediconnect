import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getCRMLeads } from "@/app/dashboard/admin/_actions";
import { generatePDFStream } from "@/lib/pdf/generate-pdf";
import { CRMReportPDF } from "@/lib/pdf/CRMReportPDF";
import React from "react";

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const leads = await getCRMLeads();
    const stream = await generatePDFStream(React.createElement(CRMReportPDF, { leads }));

    return new NextResponse(stream as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="CRM_Leads_Report_${new Date().toISOString().split("T")[0]}.pdf"`,
      },
    });
  } catch (error) {
    console.error("CRM Report PDF Error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
