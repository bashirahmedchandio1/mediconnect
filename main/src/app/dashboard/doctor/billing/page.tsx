import { requireDoctor } from "@/lib/auth-guards";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { doctorSubscriptions } from "@/lib/db/schema";
import { getStripePlans } from "@/lib/stripe";
import { eq } from "drizzle-orm";
import { BillingPage } from "@/components/dashboard/doctor/billing/BillingPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Billing & Subscription | MediConnect",
  description: "Manage your MediConnect platform subscription.",
};

export default async function DoctorBillingPage() {
  const session = await requireDoctor();
  if (!session) redirect("/auth/sign-in");

  const [sub] = await db
    .select()
    .from(doctorSubscriptions)
    .where(eq(doctorSubscriptions.doctorId, session.user.id))
    .limit(1);

  let plans;
  try {
    plans = await getStripePlans();
  } catch {
    plans = {
      monthly: { priceId: "", interval: "month" as const, amount: 9900, currency: "usd", name: "MediConnect Monthly" },
      annual:  { priceId: "", interval: "year"  as const, amount: 99000, currency: "usd", name: "MediConnect Annual", savingsPercent: 16 },
    };
  }

  const subscription = sub
    ? {
        status: sub.status,
        planInterval: sub.planInterval,
        currentPeriodEnd: sub.currentPeriodEnd?.toISOString() ?? null,
        cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
        trialEndsAt: sub.trialEndsAt?.toISOString() ?? null,
      }
    : null;

  return <BillingPage subscription={subscription} plans={plans} />;
}
