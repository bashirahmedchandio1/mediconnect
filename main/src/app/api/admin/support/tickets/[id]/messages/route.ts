import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { supportTicketMessages, supportTickets, user } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { sendTicketReplyEmail } from "@/lib/email";
import { requireAdmin } from "@/lib/auth-guards";
import { z } from "zod";

const PostMessageSchema = z.object({
  content: z.string().min(1).max(5000),
  isInternal: z.boolean().optional().default(false),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const { id } = await context.params;
    const body = await request.json();

    const parsed = PostMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const newId = uuid();
    await db.insert(supportTicketMessages).values({
      id: newId,
      ticketId: id,
      authorId: session.user.id,
      content: parsed.data.content,
      isInternal: parsed.data.isInternal,
    });

    // Send reply email to ticket submitter (only for non-internal messages)
    if (!parsed.data.isInternal) {
      const [ticket] = await db
        .select({
          ticketNumber: supportTickets.ticketNumber,
          subject: supportTickets.subject,
          submitterEmail: user.email,
        })
        .from(supportTickets)
        .leftJoin(user, eq(supportTickets.submittedBy, user.id))
        .where(eq(supportTickets.id, id));

      if (ticket?.submitterEmail) {
        await sendTicketReplyEmail({
          to: ticket.submitterEmail,
          ticketNumber: ticket.ticketNumber,
          subject: ticket.subject,
          replierName: session.user.name ?? "Support Team",
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}
