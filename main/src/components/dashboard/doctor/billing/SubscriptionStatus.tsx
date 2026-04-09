"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, AlertCircle, Clock, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface SubscriptionData {
  status: string;
  planInterval: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  trialEndsAt: string | null;
}

interface SubscriptionStatusProps {
  subscription: SubscriptionData;
}

const statusConfig: Record<string, { label: string; icon: React.ElementType; badgeClass: string }> = {
  active:    { label: "Active",    icon: CheckCircle,  badgeClass: "bg-teal-50 text-teal-700" },
  trialing:  { label: "Trial",     icon: Clock,        badgeClass: "bg-blue-50 text-blue-700" },
  past_due:  { label: "Past Due",  icon: AlertCircle,  badgeClass: "bg-amber-50 text-amber-700" },
  suspended: { label: "Suspended", icon: XCircle,      badgeClass: "bg-red-50 text-red-700" },
  cancelled: { label: "Cancelled", icon: XCircle,      badgeClass: "bg-gray-100 text-gray-500" },
};

export function SubscriptionStatus({ subscription }: SubscriptionStatusProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const config = statusConfig[subscription.status] ?? statusConfig.cancelled;
  const StatusIcon = config.icon;

  const nextBillingDate = subscription.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : null;

  const trialEndsDate = subscription.trialEndsAt
    ? new Date(subscription.trialEndsAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : null;

  async function handleManagePortal() {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        router.push(data.url);
      } else {
        alert(data.error ?? "Failed to open billing portal");
        setLoading(false);
      }
    } catch {
      alert("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">
            Current Plan
          </p>
          <p className="text-xl font-bold text-gray-900 capitalize">
            MediConnect {subscription.planInterval ?? "Plan"}
          </p>
        </div>
        <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full", config.badgeClass)}>
          <StatusIcon className="w-3.5 h-3.5" />
          {config.label}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-50">
        {trialEndsDate && (
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Trial ends</p>
            <p className="text-sm font-semibold text-gray-900">{trialEndsDate}</p>
          </div>
        )}
        {nextBillingDate && (
          <div>
            <p className="text-xs text-gray-400 mb-0.5">
              {subscription.cancelAtPeriodEnd ? "Access ends" : "Next billing date"}
            </p>
            <p className="text-sm font-semibold text-gray-900">{nextBillingDate}</p>
          </div>
        )}
      </div>

      {subscription.status === "past_due" && (
        <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
          <p className="text-sm text-amber-800 font-medium">
            Your last payment failed. Please update your payment method to avoid service interruption.
          </p>
        </div>
      )}

      {subscription.cancelAtPeriodEnd && (
        <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3">
          <p className="text-sm text-gray-600">
            Your subscription is set to cancel on {nextBillingDate}. You can reactivate it in the billing portal.
          </p>
        </div>
      )}

      <button
        onClick={handleManagePortal}
        disabled={loading}
        className="w-full py-2.5 rounded-xl bg-gray-900 text-white font-medium text-sm hover:bg-gray-800 transition-colors disabled:opacity-50"
      >
        {loading ? "Opening portal…" : "Manage Subscription"}
      </button>
    </div>
  );
}
