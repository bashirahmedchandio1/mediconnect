import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { supportTicketMessages, supportTickets } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

async function getSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    const { id } = await context.params;
    const body = await request.json();
    
    if (!body.content) {
      return NextResponse.json({ error: "Missing content" }, { status: 400 });
    }

    // Verify ticket ownership
    const [ticket] = await db.select().from(supportTickets).where(eq(supportTickets.id, id));
    if (!ticket || ticket.submittedBy !== session.user.id) {
      return NextResponse.json({ error: "Not found or forbidden" }, { status: 403 });
    }

    const newId = uuid();
    await db.insert(supportTicketMessages).values({
      id: newId,
      ticketId: id,
      authorId: session.user.id,
      content: body.content,
      isInternal: false,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}
