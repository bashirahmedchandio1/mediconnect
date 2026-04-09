import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { supportTickets, supportTicketMessages, user } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { sendTicketResolvedEmail } from "@/lib/email";
import { requireAdmin } from "@/lib/auth-guards";
import { z } from "zod";

const UpdateTicketSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignedTo: z.string().optional(),
  resolution: z.string().max(2000).optional(),
});

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    const { id } = await context.params;

    const [ticket] = await db.select({
      id: supportTickets.id,
      ticketNumber: supportTickets.ticketNumber,
      category: supportTickets.category,
      priority: supportTickets.priority,
      status: supportTickets.status,
      subject: supportTickets.subject,
      description: supportTickets.description,
      createdAt: supportTickets.createdAt,
      resolution: supportTickets.resolution,
      assignedTo: supportTickets.assignedTo,
      submittedByName: user.name,
      submittedByEmail: user.email,
      submittedByRole: user.userType,
    })
    .from(supportTickets)
    .leftJoin(user, eq(supportTickets.submittedBy, user.id))
    .where(eq(supportTickets.id, id));

    if (!ticket) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const messages = await db.select({
      id: supportTicketMessages.id,
      content: supportTicketMessages.content,
      isInternal: supportTicketMessages.isInternal,
      createdAt: supportTicketMessages.createdAt,
      authorName: user.name,
      authorRole: user.role,
    })
    .from(supportTicketMessages)
    .leftJoin(user, eq(supportTicketMessages.authorId, user.id))
    .where(eq(supportTicketMessages.ticketId, id))
    .orderBy(desc(supportTicketMessages.createdAt));

    return NextResponse.json({ ...ticket, messages });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const { id } = await context.params;
    const body = await request.json();

    const parsed = UpdateTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updates: Record<string, any> = {};
    for (const [key, val] of Object.entries(parsed.data)) {
      if (val !== undefined) updates[key] = val;
    }
    
    if (Object.keys(updates).length > 0) {
      updates.updatedAt = new Date();
      if (body.status === "resolved" && !body.resolvedAt) {
        updates.resolvedAt = new Date();
      }
      await db.update(supportTickets).set(updates).where(eq(supportTickets.id, id));
    }

    // Send resolved email to ticket submitter when status changes to "resolved"
    if (body.status === "resolved") {
      const [ticket] = await db
        .select({
          ticketNumber: supportTickets.ticketNumber,
          subject: supportTickets.subject,
          resolution: supportTickets.resolution,
          submitterEmail: user.email,
        })
        .from(supportTickets)
        .leftJoin(user, eq(supportTickets.submittedBy, user.id))
        .where(eq(supportTickets.id, id));

      if (ticket?.submitterEmail) {
        await sendTicketResolvedEmail({
          to: ticket.submitterEmail,
          ticketNumber: ticket.ticketNumber,
          subject: ticket.subject,
          resolution: body.resolution ?? ticket.resolution ?? "",
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}
