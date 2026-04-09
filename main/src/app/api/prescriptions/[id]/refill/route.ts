import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { prescriptions } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { headers } from "next/headers";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const [rx] = await db
    .select()
    .from(prescriptions)
    .where(
      and(
        eq(prescriptions.id, id),
        eq(prescriptions.patientId, session.user.id)
      )
    );

  if (!rx) return Response.json({ error: "Not found" }, { status: 404 });
  if ((rx.refillsUsed ?? 0) >= (rx.refillsAllowed ?? 0)) {
    return Response.json({ error: "No refills remaining" }, { status: 400 });
  }

  await db
    .update(prescriptions)
    .set({ status: "refill_requested" })
    .where(eq(prescriptions.id, id));

  return Response.json({ success: true });
}
