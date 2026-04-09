import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { supportTickets, supportTicketMessages, user, auditLogs } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { generatePDFStream } from "@/lib/pdf/generate-pdf";
import { TicketReportPDF } from "@/lib/pdf/TicketReportPDF";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;

    const [ticket] = await db
      .select({
        id: supportTickets.id,
        ticketNumber: supportTickets.ticketNumber,
        subject: supportTickets.subject,
        category: supportTickets.category,
        priority: supportTickets.priority,
        status: supportTickets.status,
        description: supportTickets.description,
        resolution: supportTickets.resolution,
        resolvedAt: supportTickets.resolvedAt,
        createdAt: supportTickets.createdAt,
        updatedAt: supportTickets.updatedAt,
        submitterName: user.name,
        submitterEmail: user.email,
      })
      .from(supportTickets)
      .leftJoin(user, eq(supportTickets.submittedBy, user.id))
      .where(eq(supportTickets.id, id));

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    const messages = await db
      .select({
        id: supportTicketMessages.id,
        content: supportTicketMessages.content,
        isInternal: supportTicketMessages.isInternal,
        createdAt: supportTicketMessages.createdAt,
        authorName: user.name,
      })
      .from(supportTicketMessages)
      .leftJoin(user, eq(supportTicketMessages.authorId, user.id))
      .where(eq(supportTicketMessages.ticketId, id))
      .orderBy(desc(supportTicketMessages.createdAt));

    // Log the export action
    await db.insert(auditLogs).values({
      id: uuid(),
      userId: session.user.id,
      action: "export",
      resource: "ticket_report_pdf",
      resourceId: id,
      details: `Generated PDF report for ticket ${ticket.ticketNumber}`,
    });

    const stream = await generatePDFStream(
      TicketReportPDF({ ticket, messages })
    );

    return new Response(stream as unknown as ReadableStream, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="ticket-report-${ticket.ticketNumber}.pdf"`,
      },
    });
  } catch (err: any) {
    console.error("Ticket PDF generation failed:", err);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
