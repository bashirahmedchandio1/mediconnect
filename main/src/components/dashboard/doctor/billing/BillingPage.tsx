import { PlanSelector } from "./PlanSelector";
import { SubscriptionStatus } from "./SubscriptionStatus";
import { CreditCard } from "lucide-react";

export interface BillingPageProps {
  subscription: {
    status: string;
    planInterval: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    trialEndsAt: string | null;
  } | null;
  plans: {
    monthly: { priceId: string; interval: string; amount: number; currency: string; name: string };
    annual:  { priceId: string; interval: string; amount: number; currency: string; name: string; savingsPercent?: number };
  };
}

export function BillingPage({ subscription, plans }: BillingPageProps) {
  const isSubscribed = subscription && !["cancelled", "suspended"].includes(subscription.status);

  return (
    <div className="w-full h-full overflow-y-auto">
      <div className="px-6 pt-6 mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
          <CreditCard className="w-5 h-5 text-teal-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing &amp; Subscription</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Manage your MediConnect platform subscription.
          </p>
        </div>
      </div>

      <div className="px-6 pb-10 max-w-3xl">
        {isSubscribed ? (
          <SubscriptionStatus subscription={subscription!} />
        ) : (
          <div className="space-y-6">
            {!subscription && (
              <div className="bg-amber-50 border border-amber-100 rounded-2xl px-5 py-4">
                <p className="text-sm font-semibold text-amber-800">Subscription required to go live</p>
                <p className="text-xs text-amber-600 mt-1">
                  Subscribe to appear in patient search results and start accepting appointments.
                </p>
              </div>
            )}
            <PlanSelector plans={plans} />
          </div>
        )}
      </div>
    </div>
  );
}
