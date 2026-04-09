import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { doctorProfiles, appointments } from "@/lib/db/schema";
import { eq, and, gte, lte, or } from "drizzle-orm";
import { headers } from "next/headers";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const dateStr = searchParams.get("date");

  // Get doctor's availability config
  const [doctor] = await db
    .select({ availabilityJson: doctorProfiles.availabilityJson })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, id));

  if (!doctor) return Response.json({ error: "Doctor not found" }, { status: 404 });

  // Get existing appointments for the requested date
  let bookedSlots: string[] = [];
  if (dateStr) {
    const date = new Date(dateStr);
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const existing = await db
      .select({ scheduledAt: appointments.scheduledAt })
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, id),
          gte(appointments.scheduledAt, dayStart),
          lte(appointments.scheduledAt, dayEnd),
          or(eq(appointments.status, "pending"), eq(appointments.status, "confirmed"))
        )
      );

    bookedSlots = existing.map((a) => a.scheduledAt.toISOString());
  }

  // Generate available time slots based on availability config
  const availability = doctor.availabilityJson ?? {};
  const dayOfWeek = dateStr
    ? new Date(dateStr).toLocaleDateString("en-US", { weekday: "long" }).toLowerCase()
    : "";
  const daySlots = (availability as Record<string, { start: string; end: string }[]>)[dayOfWeek] ?? [];

  // Generate 30-min slots
  const slots: { time: string; available: boolean }[] = [];
  for (const range of daySlots) {
    const [startH, startM] = range.start.split(":").map(Number);
    const [endH, endM] = range.end.split(":").map(Number);
    let current = startH * 60 + startM;
    const end = endH * 60 + endM;

    while (current + 30 <= end) {
      const h = Math.floor(current / 60);
      const m = current % 60;
      const slotDate = new Date(dateStr ?? new Date());
      slotDate.setHours(h, m, 0, 0);
      const isBooked = bookedSlots.some(
        (b) => Math.abs(new Date(b).getTime() - slotDate.getTime()) < 30 * 60 * 1000
      );
      slots.push({
        time: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
        available: !isBooked,
      });
      current += 30;
    }
  }

  // If no availability config, return default business hours
  if (slots.length === 0 && dateStr) {
    for (let h = 9; h < 17; h++) {
      for (const m of [0, 30]) {
        const slotDate = new Date(dateStr);
        slotDate.setHours(h, m, 0, 0);
        const isBooked = bookedSlots.some(
          (b) => Math.abs(new Date(b).getTime() - slotDate.getTime()) < 30 * 60 * 1000
        );
        slots.push({
          time: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
          available: !isBooked,
        });
      }
    }
  }

  return Response.json({ availability: doctor.availabilityJson, slots, bookedSlots });
}
