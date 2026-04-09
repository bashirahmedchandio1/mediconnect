import { NextResponse } from "next/server";
import { banPatient, unbanPatient } from "@/app/dashboard/admin/_actions";
import { requireAdmin } from "@/lib/auth-guards";
import { z } from "zod";

const UpdatePatientStatusSchema = z.object({
  banned: z.boolean(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const { id } = await context.params;
    const body = await request.json();
    const parsed = UpdatePatientStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload. Pass { banned: boolean }" }, { status: 400 });
    }

    if (parsed.data.banned) {
      await banPatient(id);
      return NextResponse.json({ success: true, status: "banned" });
    } else {
      await unbanPatient(id);
      return NextResponse.json({ success: true, status: "active" });
    }
  } catch (error: any) {
    console.error("Error updating patient status:", error);
    return NextResponse.json({ error: error.message || "Internal Error" }, { status: 500 });
  }
}
