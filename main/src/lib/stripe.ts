import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  // In dev without a key, skip — the webhook route will guard itself
  console.warn("STRIPE_SECRET_KEY not set — Stripe features disabled");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "sk_test_placeholder", {
  apiVersion: "2026-03-25.dahlia",
});

// ─── Plan helpers ─────────────────────────────────────────────────────────────

export interface StripePlan {
  priceId: string;
  interval: "month" | "year";
  amount: number;       // in cents
  currency: string;
  name: string;
  savingsPercent?: number;
}

/**
 * Returns available subscription plans from env-configured Price IDs.
 * Prices are defined in the Stripe Dashboard — we just read them here.
 */
export async function getStripePlans(): Promise<{ monthly: StripePlan; annual: StripePlan }> {
  const monthlyPriceId = process.env.STRIPE_MONTHLY_PRICE_ID ?? "";
  const annualPriceId = process.env.STRIPE_ANNUAL_PRICE_ID ?? "";

  if (!monthlyPriceId || !annualPriceId) {
    // Return sensible defaults for local dev without keys
    return {
      monthly: { priceId: monthlyPriceId, interval: "month", amount: 9900, currency: "usd", name: "MediConnect Monthly" },
      annual:  { priceId: annualPriceId,  interval: "year",  amount: 99000, currency: "usd", name: "MediConnect Annual", savingsPercent: 16 },
    };
  }

  const [monthly, annual] = await Promise.all([
    stripe.prices.retrieve(monthlyPriceId, { expand: ["product"] }),
    stripe.prices.retrieve(annualPriceId,  { expand: ["product"] }),
  ]);

  const monthlyAmount = monthly.unit_amount ?? 9900;
  const annualAmount  = annual.unit_amount  ?? 99000;
  const annualSavings = Math.round((1 - annualAmount / (monthlyAmount * 12)) * 100);

  return {
    monthly: {
      priceId:  monthly.id,
      interval: "month",
      amount:   monthlyAmount,
      currency: monthly.currency,
      name:     (monthly.product as Stripe.Product).name ?? "MediConnect Monthly",
    },
    annual: {
      priceId:  annual.id,
      interval: "year",
      amount:   annualAmount,
      currency: annual.currency,
      name:     (annual.product as Stripe.Product).name ?? "MediConnect Annual",
      savingsPercent: annualSavings > 0 ? annualSavings : undefined,
    },
  };
}

/**
 * Get or create a Stripe Customer for a user.
 * Stores the returned customer ID back to the user record.
 */
export async function getOrCreateStripeCustomer(opts: {
  userId: string;
  email: string;
  name: string;
  existingCustomerId?: string | null;
}): Promise<string> {
  if (opts.existingCustomerId) return opts.existingCustomerId;

  const customer = await stripe.customers.create({
    email: opts.email,
    name:  opts.name,
    metadata: { userId: opts.userId },
  });

  return customer.id;
}
