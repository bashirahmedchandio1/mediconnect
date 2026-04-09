import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  aiInsights,
  appointments,
  prescriptions,
  consultations,
} from "@/lib/db/schema";
import { eq, and, desc, gte, lte } from "drizzle-orm";
import { headers } from "next/headers";
import { v4 as uuid } from "uuid";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const results = await db
    .select()
    .from(aiInsights)
    .where(
      and(
        eq(aiInsights.patientId, session.user.id),
        eq(aiInsights.dismissed, false)
      )
    )
    .orderBy(desc(aiInsights.generatedAt));

  return Response.json(results);
}

// POST triggers insight generation for the current patient
export async function POST() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const patientId = session.user.id;
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Gather patient health data
  const [recentAppts, activeRx, recentConsults] = await Promise.all([
    db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.patientId, patientId),
          gte(appointments.scheduledAt, thirtyDaysAgo)
        )
      )
      .orderBy(desc(appointments.scheduledAt)),
    db
      .select()
      .from(prescriptions)
      .where(
        and(
          eq(prescriptions.patientId, patientId),
          eq(prescriptions.status, "active")
        )
      ),
    db
      .select()
      .from(consultations)
      .where(eq(consultations.patientId, patientId))
      .orderBy(desc(consultations.createdAt))
      .limit(5),
  ]);

  // Generate insights based on data patterns (rule-based fallback when no Claude API key)
  const insights: {
    type: string;
    title: string;
    content: string;
    actionUrl: string;
    priority: string;
  }[] = [];

  // Check for expiring prescriptions
  for (const rx of activeRx) {
    if (rx.expiresAt) {
      const daysUntilExpiry = Math.ceil(
        (rx.expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysUntilExpiry <= 7 && daysUntilExpiry > 0) {
        insights.push({
          type: "reminder",
          title: `${rx.medicationName} expires soon`,
          content: `Your prescription for ${rx.medicationName} expires in ${daysUntilExpiry} day${daysUntilExpiry !== 1 ? "s" : ""}. Consider requesting a refill.`,
          actionUrl: "/dashboard/patient/prescriptions",
          priority: daysUntilExpiry <= 3 ? "high" : "medium",
        });
      }
    }
  }

  // Check for appointment gaps
  const lastAppointment = recentAppts[0];
  if (lastAppointment) {
    const daysSinceLast = Math.ceil(
      (now.getTime() - lastAppointment.scheduledAt.getTime()) /
        (1000 * 60 * 60 * 24)
    );
    if (daysSinceLast > 90) {
      insights.push({
        type: "alert",
        title: "Time for a checkup",
        content: `It's been ${daysSinceLast} days since your last appointment. Regular checkups help catch issues early.`,
        actionUrl: "/dashboard/patient/find-doctor",
        priority: "medium",
      });
    }
  } else {
    insights.push({
      type: "alert",
      title: "Book your first appointment",
      content:
        "You haven't had any appointments yet. Start your health journey by booking with a doctor.",
      actionUrl: "/dashboard/patient/find-doctor",
      priority: "high",
    });
  }

  // Check for follow-ups
  for (const consult of recentConsults) {
    if (consult.followUpDate && consult.followUpDate > now) {
      const daysUntil = Math.ceil(
        (consult.followUpDate.getTime() - now.getTime()) /
          (1000 * 60 * 60 * 24)
      );
      if (daysUntil <= 7) {
        insights.push({
          type: "prep",
          title: "Follow-up appointment due",
          content: `You have a follow-up due in ${daysUntil} day${daysUntil !== 1 ? "s" : ""}. Book your appointment to stay on track.`,
          actionUrl: "/dashboard/patient/find-doctor",
          priority: "high",
        });
      }
    }
  }

  // If Claude API key is available, try AI-generated insights
  if (process.env.ANTHROPIC_API_KEY && insights.length === 0) {
    try {
      const Anthropic = (await import("@anthropic-ai/sdk")).default;
      const anthropic = new Anthropic();

      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 500,
        messages: [
          {
            role: "user",
            content: `You are a health assistant. Based on this patient data, generate 1-2 helpful, actionable health insights in JSON format.

Recent appointments: ${recentAppts.length} in last 30 days
Active prescriptions: ${activeRx.map((r) => r.medicationName).join(", ") || "none"}
Recent consultations: ${recentConsults.length}

Return a JSON array: [{ "type": "reminder"|"summary"|"alert"|"prep", "title": "short title", "content": "plain language advice", "actionUrl": "/dashboard/patient/...", "priority": "low"|"medium"|"high" }]

Only return the JSON array, nothing else.`,
          },
        ],
      });

      const text =
        response.content[0].type === "text" ? response.content[0].text : "";
      const aiResults = JSON.parse(text);
      insights.push(...aiResults);
    } catch {
      // Fall through to rule-based insights
    }
  }

  // Save insights to DB
  for (const insight of insights) {
    await db.insert(aiInsights).values({
      id: uuid(),
      patientId,
      type: insight.type,
      title: insight.title,
      content: insight.content,
      actionUrl: insight.actionUrl,
      priority: insight.priority,
      dismissed: false,
      expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
    });
  }

  return Response.json({ generated: insights.length, insights });
}
