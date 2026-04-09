import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { healthRecords } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { headers } from "next/headers";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const [result] = await db
    .select()
    .from(healthRecords)
    .where(
      and(
        eq(healthRecords.id, id),
        eq(healthRecords.patientId, session.user.id)
      )
    );

  if (!result) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(result);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  await db
    .delete(healthRecords)
    .where(
      and(
        eq(healthRecords.id, id),
        eq(healthRecords.patientId, session.user.id)
      )
    );

  return Response.json({ success: true });
}
