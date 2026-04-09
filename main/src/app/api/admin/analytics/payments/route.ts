import { requireAdmin } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { consultationPayments, doctorSubscriptions, user } from "@/lib/db/schema";
import { eq, and, gte, lte, inArray } from "drizzle-orm";

export async function GET(request: Request) {
  const session = await requireAdmin();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const fromDate = from ? new Date(from) : undefined;
  const toDate = to ? new Date(to) : undefined;

  // ── Subscription metrics ──────────────────────────────────────────────────
  const allSubs = await db
    .select({
      status: doctorSubscriptions.status,
      planInterval: doctorSubscriptions.planInterval,
      stripePriceId: doctorSubscriptions.stripePriceId,
    })
    .from(doctorSubscriptions);

  const activeCount = allSubs.filter((s) => s.status === "active").length;
  const trialingCount = allSubs.filter((s) => s.status === "trialing").length;
  const pastDueCount = allSubs.filter((s) => s.status === "past_due").length;
  const cancelledThisPeriod = allSubs.filter((s) => s.status === "cancelled").length;

  // MRR approximation from plan interval (without hitting Stripe API)
  // This uses plan amounts from env as fallback
  const MONTHLY_PRICE = Number(process.env.STRIPE_MONTHLY_PRICE_AMOUNT ?? 9900) / 100;
  const ANNUAL_PRICE = Number(process.env.STRIPE_ANNUAL_PRICE_AMOUNT ?? 99000) / 100;
  const activeSubs = allSubs.filter((s) => s.status === "active" || s.status === "trialing");
  const mrr = activeSubs.reduce((sum, s) => {
    if (s.planInterval === "annual") return sum + ANNUAL_PRICE / 12;
    return sum + MONTHLY_PRICE;
  }, 0);

  // ── Consultation payment metrics ──────────────────────────────────────────
  const paymentConditions = [];
  if (fromDate) paymentConditions.push(gte(consultationPayments.createdAt, fromDate));
  if (toDate) paymentConditions.push(lte(consultationPayments.createdAt, toDate));

  const payments = await db
    .select()
    .from(consultationPayments)
    .where(paymentConditions.length > 0 ? and(...paymentConditions) : undefined);

  const succeeded = payments.filter((p) => p.status === "succeeded" || p.status === "refunded");
  const totalRevenue = succeeded.reduce((sum, p) => sum + Number(p.amount), 0);
  const refunded = payments.filter((p) => p.status === "refunded");
  const refundedAmount = refunded.reduce((sum, p) => sum + Number(p.refundAmount ?? 0), 0);
  const failed = payments.filter((p) => p.status === "failed");

  // ── Subscription table ────────────────────────────────────────────────────
  const subscriptionRows = await db
    .select({
      doctorId: doctorSubscriptions.doctorId,
      planInterval: doctorSubscriptions.planInterval,
      status: doctorSubscriptions.status,
      currentPeriodEnd: doctorSubscriptions.currentPeriodEnd,
      doctorName: user.name,
    })
    .from(doctorSubscriptions)
    .leftJoin(user, eq(doctorSubscriptions.doctorId, user.id))
    .where(inArray(doctorSubscriptions.status, ["active", "trialing", "past_due"]));

  return Response.json({
    subscriptions: {
      activeCount,
      trialingCount,
      pastDueCount,
      cancelledThisPeriod,
      mrr: Math.round(mrr * 100) / 100,
    },
    consultations: {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalCount: succeeded.length,
      refundedCount: refunded.length,
      refundedAmount: Math.round(refundedAmount * 100) / 100,
      failedCount: failed.length,
    },
    failedPayments: [],
    subscriptionTable: subscriptionRows.map((r) => ({
      doctorId: r.doctorId,
      doctorName: r.doctorName ?? "Unknown",
      planInterval: r.planInterval ?? "monthly",
      status: r.status,
      currentPeriodEnd: r.currentPeriodEnd?.toISOString() ?? null,
    })),
  });
}
