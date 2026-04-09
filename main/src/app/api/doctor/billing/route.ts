import { requireDoctor } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { doctorSubscriptions } from "@/lib/db/schema";
import { getStripePlans } from "@/lib/stripe";
import { eq } from "drizzle-orm";

export async function GET() {
  const session = await requireDoctor();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [sub] = await db
    .select()
    .from(doctorSubscriptions)
    .where(eq(doctorSubscriptions.doctorId, session.user.id))
    .limit(1);

  let plans;
  try {
    plans = await getStripePlans();
  } catch {
    // Fallback if Stripe keys not configured
    plans = {
      monthly: { priceId: "", interval: "month" as const, amount: 9900, currency: "usd", name: "MediConnect Monthly" },
      annual:  { priceId: "", interval: "year"  as const, amount: 99000, currency: "usd", name: "MediConnect Annual", savingsPercent: 16 },
    };
  }

  return Response.json({
    subscription: sub
      ? {
          status: sub.status,
          planInterval: sub.planInterval,
          currentPeriodEnd: sub.currentPeriodEnd?.toISOString() ?? null,
          cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
          trialEndsAt: sub.trialEndsAt?.toISOString() ?? null,
        }
      : null,
    plans,
  });
}
