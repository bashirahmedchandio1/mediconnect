"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Zap } from "lucide-react";

interface Plan {
  priceId: string;
  interval: string;
  amount: number;
  currency: string;
  name: string;
  savingsPercent?: number;
}

interface PlanSelectorProps {
  plans: { monthly: Plan; annual: Plan };
}

export function PlanSelector({ plans }: PlanSelectorProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<"monthly" | "annual" | null>(null);

  async function handleSubscribe(priceId: string, interval: "monthly" | "annual") {
    if (!priceId) {
      alert("Stripe is not configured. Add your Price IDs to .env.local.");
      return;
    }
    setLoading(interval);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "subscription", priceId }),
      });
      const data = await res.json();
      if (data.url) {
        router.push(data.url);
      } else {
        alert(data.error ?? "Failed to start checkout");
        setLoading(null);
      }
    } catch {
      alert("Something went wrong. Please try again.");
      setLoading(null);
    }
  }

  const formatAmount = (amount: number, currency: string) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-100 rounded-2xl px-5 py-4 flex items-start gap-3">
        <Zap className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-blue-800">14-Day Free Trial</p>
          <p className="text-xs text-blue-600 mt-0.5">
            Start your trial today — no payment required. You&apos;ll only be billed after the trial ends.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Monthly */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Monthly</p>
          <p className="text-3xl font-black text-gray-900">
            {formatAmount(plans.monthly.amount, plans.monthly.currency)}
          </p>
          <p className="text-sm text-gray-400 mb-5">per month, billed monthly</p>
          <ul className="space-y-2 mb-6 flex-1">
            {["Unlimited patient consultations", "Video & chat appointments", "Prescription management", "AI health insights", "Analytics & earnings"].map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                <CheckCircle className="w-4 h-4 text-teal-500 shrink-0" />
                {f}
              </li>
            ))}
          </ul>
          <button
            onClick={() => handleSubscribe(plans.monthly.priceId, "monthly")}
            disabled={loading !== null}
            className="w-full py-2.5 rounded-xl border border-gray-200 text-gray-800 font-medium text-sm hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {loading === "monthly" ? "Redirecting…" : "Start Monthly Plan"}
          </button>
        </div>

        {/* Annual */}
        <div className="bg-teal-600 rounded-2xl p-6 flex flex-col relative overflow-hidden">
          {plans.annual.savingsPercent && (
            <span className="absolute top-4 right-4 bg-teal-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
              Save {plans.annual.savingsPercent}%
            </span>
          )}
          <p className="text-xs font-bold uppercase tracking-wider text-teal-200 mb-1">Annual</p>
          <p className="text-3xl font-black text-white">
            {formatAmount(Math.round(plans.annual.amount / 12), plans.annual.currency)}
          </p>
          <p className="text-sm text-teal-200 mb-5">
            per month — {formatAmount(plans.annual.amount, plans.annual.currency)}/year
          </p>
          <ul className="space-y-2 mb-6 flex-1">
            {["Everything in Monthly", "Priority support", "Advanced analytics", "Custom availability settings", "Early access to new features"].map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-teal-100">
                <CheckCircle className="w-4 h-4 text-teal-300 shrink-0" />
                {f}
              </li>
            ))}
          </ul>
          <button
            onClick={() => handleSubscribe(plans.annual.priceId, "annual")}
            disabled={loading !== null}
            className="w-full py-2.5 rounded-xl bg-white text-teal-700 font-semibold text-sm hover:bg-teal-50 transition-colors disabled:opacity-50"
          >
            {loading === "annual" ? "Redirecting…" : "Start Annual Plan"}
          </button>
        </div>
      </div>
    </div>
  );
}
