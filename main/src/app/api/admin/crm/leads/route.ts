import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { crmLeads, user } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

const CreateLeadSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  source: z.enum(["referral", "ads", "organic", "demo"]),
  status: z.enum(["new", "contacted", "qualified", "lost", "converted"]).optional().default("new"),
  notes: z.string().optional(),
});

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
      id: crmLeads.id,
      name: crmLeads.name,
      email: crmLeads.email,
      phone: crmLeads.phone,
      company: crmLeads.company,
      source: crmLeads.source,
      status: crmLeads.status,
      notes: crmLeads.notes,
      assignedToUser: user.name,
      createdAt: crmLeads.createdAt,
    })
    .from(crmLeads)
    .leftJoin(user, eq(crmLeads.assignedTo, user.id));

    if (status) {
      query = query.where(eq(crmLeads.status, status)) as any;
    }

    const leads = await query.orderBy(desc(crmLeads.createdAt));
    return NextResponse.json(leads);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();

    const parsed = CreateLeadSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const newId = uuid();
    await db.insert(crmLeads).values({
      id: newId,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      company: parsed.data.company,
      source: parsed.data.source,
      status: parsed.data.status,
      notes: parsed.data.notes,
      assignedTo: body.assignedTo,
    });

    return NextResponse.json({ success: true, id: newId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}
