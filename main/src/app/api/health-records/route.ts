import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { healthRecords } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { headers } from "next/headers";
import { v4 as uuid } from "uuid";
import { z } from "zod";

const CreateHealthRecordSchema = z.object({
  type: z.enum(["lab_result", "imaging", "prescription", "vaccination", "visit_note", "other"]),
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  fileUrl: z.string().url(),
  fileSize: z.number().int().positive().optional(),
  mimeType: z.string().max(100).optional(),
  recordDate: z.string().datetime().optional(),
});

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");

  const conditions = [eq(healthRecords.patientId, session.user.id)];
  if (type) conditions.push(eq(healthRecords.type, type));

  const results = await db
    .select()
    .from(healthRecords)
    .where(and(...conditions))
    .orderBy(desc(healthRecords.createdAt));

  return Response.json(results);
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = CreateHealthRecordSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { type, title, description, fileUrl, fileSize, mimeType, recordDate } = parsed.data;
  const id = uuid();
  await db.insert(healthRecords).values({
    id,
    patientId: session.user.id,
    uploadedBy: session.user.id,
    type,
    title,
    description,
    fileUrl,
    fileSize,
    mimeType,
    recordDate: recordDate ? new Date(recordDate) : null,
  });

  return Response.json({ id }, { status: 201 });
}
