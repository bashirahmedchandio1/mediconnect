import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { crmNotes, user } from "@/lib/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { requireAdmin } from "@/lib/auth-guards";
import { z } from "zod";

const CreateNoteSchema = z.object({
  entityType: z.enum(["lead", "doctor", "patient"]),
  entityId: z.string().min(1),
  content: z.string().min(1).max(2000),
});

export async function GET(request: Request) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("entityType");
    const entityId = searchParams.get("entityId");

    if (!entityType || !entityId) {
      return NextResponse.json({ error: "Missing entityType or entityId" }, { status: 400 });
    }

    const notes = await db.select({
      id: crmNotes.id,
      content: crmNotes.content,
      createdAt: crmNotes.createdAt,
      authorId: crmNotes.authorId,
      authorName: user.name,
      authorImage: user.image,
    })
    .from(crmNotes)
    .leftJoin(user, eq(crmNotes.authorId, user.id))
    .where(and(eq(crmNotes.entityType, entityType), eq(crmNotes.entityId, entityId)))
    .orderBy(desc(crmNotes.createdAt));

    return NextResponse.json(notes);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const body = await request.json();
    const parsed = CreateNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const newId = uuid();
    await db.insert(crmNotes).values({
      id: newId,
      entityType: parsed.data.entityType,
      entityId: parsed.data.entityId,
      content: parsed.data.content,
      authorId: session.user.id,
    });

    return NextResponse.json({ success: true, id: newId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.message === "Unauthorized" ? 403 : 500 });
  }
}
