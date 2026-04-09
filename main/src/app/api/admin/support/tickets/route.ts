import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { supportTickets, user } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }
}

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    
    let query = db.select({
      id: supportTickets.id,
      ticketNumber: supportTickets.ticketNumber,
      category: supportTickets.category,
      priority: supportTickets.priority,
      status: supportTickets.status,
      subject: supportTickets.subject,
      createdAt: supportTickets.createdAt,
      submittedByUserName: user.name,
      submittedByUserEmail: user.email,
    })
    .from(supportTickets)
    .leftJoin(user, eq(supportTickets.submittedBy, user.id));

    if (status) {
      query = query.where(eq(supportTickets.status, status)) as any;
    }

    const tickets = await query.orderBy(desc(supportTickets.createdAt));
      
    return NextResponse.json(tickets);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}
