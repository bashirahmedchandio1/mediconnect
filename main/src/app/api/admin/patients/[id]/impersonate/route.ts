import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { user, auditLogs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { requireAdmin } from "@/lib/auth-guards";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const { id } = await context.params;

    // Verify the target user exists and is a patient
    const [targetUser] = await db
      .select({ id: user.id, userType: user.userType, name: user.name })
      .from(user)
      .where(eq(user.id, id));

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Impersonate using better-auth admin plugin
    const result = await auth.api.impersonateUser({
      body: { userId: id },
      headers: await headers(),
    });

    // Write audit log
    await db.insert(auditLogs).values({
      id: uuid(),
      userId: session.user.id,
      action: "update",
      resource: "user_impersonation",
      resourceId: id,
      details: `Admin impersonated user: ${targetUser.name} (${targetUser.userType})`,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Error impersonating user:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
