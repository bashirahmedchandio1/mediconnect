import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { supportTickets } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { sendTicketCreatedEmail } from "@/lib/email";

const CreateTicketSchema = z.object({
  subject: z.string().min(3).max(200),
  description: z.string().min(10),
  category: z.enum(["complaint", "report", "billing", "technical", "other"]),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional().default("medium"),
  relatedEntityType: z.enum(["appointment", "doctor", "prescription"]).optional(),
  relatedEntityId: z.string().optional(),
});

async function getSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return session;
}

function generateTicketNumber() {
  const num = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
  const year = new Date().getFullYear();
  return `TKT-${year}-${num}`;
}

export async function GET(request: Request) {
  try {
    const session = await getSession();
    
    const tickets = await db.select()
      .from(supportTickets)
      .where(eq(supportTickets.submittedBy, session.user.id))
      .orderBy(desc(supportTickets.createdAt));
      
    return NextResponse.json(tickets);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const body = await request.json();

    const parsed = CreateTicketSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const newId = uuid();
    let ticketNum = generateTicketNumber();
    // In production, catch unique constraint violation and retry, or use a sequence

    await db.insert(supportTickets).values({
      id: newId,
      ticketNumber: ticketNum,
      submittedBy: session.user.id,
      category: parsed.data.category,
      priority: parsed.data.priority,
      status: "open",
      subject: parsed.data.subject,
      description: parsed.data.description,
      relatedEntityType: parsed.data.relatedEntityType,
      relatedEntityId: parsed.data.relatedEntityId,
    });

    await sendTicketCreatedEmail({
      to: session.user.email,
      ticketNumber: ticketNum,
      subject: parsed.data.subject,
    });

    return NextResponse.json({ success: true, id: newId, ticketNumber: ticketNum });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}
