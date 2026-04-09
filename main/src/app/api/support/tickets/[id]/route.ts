import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { supportTickets, supportTicketMessages, user } from "@/lib/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;
    const isAdmin = session.user.role === "admin";

    // Fetch the ticket (join user for submitter info)
    const [ticket] = await db
      .select({
        id: supportTickets.id,
        ticketNumber: supportTickets.ticketNumber,
        category: supportTickets.category,
        priority: supportTickets.priority,
        status: supportTickets.status,
        subject: supportTickets.subject,
        description: supportTickets.description,
        attachmentUrls: supportTickets.attachmentUrls,
        relatedEntityType: supportTickets.relatedEntityType,
        relatedEntityId: supportTickets.relatedEntityId,
        resolution: supportTickets.resolution,
        resolvedAt: supportTickets.resolvedAt,
        createdAt: supportTickets.createdAt,
        updatedAt: supportTickets.updatedAt,
        submittedBy: supportTickets.submittedBy,
        assignedTo: supportTickets.assignedTo,
        submitterName: user.name,
        submitterEmail: user.email,
      })
      .from(supportTickets)
      .leftJoin(user, eq(supportTickets.submittedBy, user.id))
      .where(eq(supportTickets.id, id));

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    // Verify the requester is the ticket submitter OR an admin
    if (!isAdmin && ticket.submittedBy !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch messages — non-admins only see non-internal messages
    const messagesQuery = db
      .select({
        id: supportTicketMessages.id,
        content: supportTicketMessages.content,
        isInternal: supportTicketMessages.isInternal,
        createdAt: supportTicketMessages.createdAt,
        authorId: supportTicketMessages.authorId,
        authorName: user.name,
        authorRole: user.role,
      })
      .from(supportTicketMessages)
      .leftJoin(user, eq(supportTicketMessages.authorId, user.id))
      .where(
        isAdmin
          ? eq(supportTicketMessages.ticketId, id)
          : and(
              eq(supportTicketMessages.ticketId, id),
              eq(supportTicketMessages.isInternal, false)
            )
      )
      .orderBy(desc(supportTicketMessages.createdAt));

    const messages = await messagesQuery;

    return NextResponse.json({ ...ticket, messages });
  } catch (err: any) {
    console.error("Error fetching support ticket:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
