import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { prescriptions, user, doctorProfiles } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { generatePDFStream } from "@/lib/pdf/generate-pdf";
import { PrescriptionReportPDF } from "@/lib/pdf/PrescriptionReportPDF";
import React from "react";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await context.params;

  try {
    const [rx] = await db
      .select()
      .from(prescriptions)
      .where(eq(prescriptions.id, id));

    if (!rx) return new NextResponse("Prescription Not Found", { status: 404 });

    // Check if user is the patient or the doctor
    if (session.user.id !== rx.patientId && session.user.id !== rx.doctorId && session.user.role !== "admin") {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const [[patient], [doctor]] = await Promise.all([
      db.select({ name: user.name }).from(user).where(eq(user.id, rx.patientId)),
      db
        .select({ 
          name: user.name, 
          licenseNumber: doctorProfiles.licenseNumber 
        })
        .from(doctorProfiles)
        .innerJoin(user, eq(doctorProfiles.userId, user.id))
        .where(eq(doctorProfiles.userId, rx.doctorId)),
    ]);

    const stream = await generatePDFStream(
      React.createElement(PrescriptionReportPDF, { 
        prescription: rx, 
        doctor, 
        patient 
      })
    );

    return new NextResponse(stream as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="Prescription_${rx.medicationName}_${id.slice(0, 8)}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Prescription Report PDF Error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
