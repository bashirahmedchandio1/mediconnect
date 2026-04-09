import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { user, auditLogs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { requireAdmin } from "@/lib/auth-guards";
import { z } from "zod";

const UpdateDoctorStatusSchema = z.object({
  action: z.enum(["suspend", "activate"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const { id } = await context.params;
    const body = await request.json();

    const parsed = UpdateDoctorStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid action. Must be 'suspend' or 'activate'" },
        { status: 400 }
      );
    }

    const { action } = parsed.data;

    // Verify the target user is a doctor
    const [doctor] = await db
      .select({ id: user.id, userType: user.userType })
      .from(user)
      .where(eq(user.id, id));

    if (!doctor || doctor.userType !== "doctor") {
      return NextResponse.json({ error: "Doctor not found" }, { status: 404 });
    }

    const isSuspending = action === "suspend";

    await db
      .update(user)
      .set({
        banned: isSuspending,
        banReason: isSuspending ? "Suspended by admin" : null,
        updatedAt: new Date(),
      })
      .where(eq(user.id, id));

    // Write audit log
    await db.insert(auditLogs).values({
      id: uuid(),
      userId: session.user.id,
      action: "update",
      resource: "doctor_status",
      resourceId: id,
      details: `Admin ${isSuspending ? "suspended" : "activated"} doctor account`,
    });

    return NextResponse.json({
      success: true,
      status: isSuspending ? "suspended" : "active",
    });
  } catch (err: any) {
    console.error("Error updating doctor status:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
