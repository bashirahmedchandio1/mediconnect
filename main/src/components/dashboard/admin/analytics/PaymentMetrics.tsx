import { TrendingUp, Users, DollarSign, AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface SubscriptionRow {
  doctorId: string;
  doctorName: string;
  planInterval: string;
  status: string;
  currentPeriodEnd: string | null;
}

interface PaymentMetricsData {
  subscriptions: {
    activeCount: number;
    trialingCount: number;
    pastDueCount: number;
    cancelledThisPeriod: number;
    mrr: number;
  };
  consultations: {
    totalRevenue: number;
    totalCount: number;
    refundedCount: number;
    refundedAmount: number;
    failedCount: number;
  };
  subscriptionTable: SubscriptionRow[];
}

const statusBadge: Record<string, string> = {
  active:   "bg-teal-50 text-teal-700",
  trialing: "bg-blue-50 text-blue-700",
  past_due: "bg-amber-50 text-amber-700",
  cancelled: "bg-gray-100 text-gray-500",
  suspended: "bg-red-50 text-red-700",
};

export function PaymentMetrics({ data }: { data: PaymentMetricsData }) {
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

  const metricCards = [
    {
      label: "Monthly Recurring Revenue",
      value: fmt(data.subscriptions.mrr),
      icon: TrendingUp,
      color: "text-teal-600",
      bg: "bg-teal-50",
    },
    {
      label: "Active Subscriptions",
      value: String(data.subscriptions.activeCount + data.subscriptions.trialingCount),
      sublabel: `${data.subscriptions.trialingCount} in trial`,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Consultation Revenue",
      value: fmt(data.consultations.totalRevenue),
      sublabel: `${data.consultations.totalCount} consultations`,
      icon: DollarSign,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      label: "Failed / Past Due",
      value: String(data.subscriptions.pastDueCount + data.consultations.failedCount),
      sublabel: `${data.consultations.refundedCount} refunds (${fmt(data.consultations.refundedAmount)})`,
      icon: AlertCircle,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((card) => (
          <div key={card.label} className="bg-white border border-gray-100 rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center", card.bg)}>
                <card.icon className={cn("w-4 h-4", card.color)} />
              </div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{card.label}</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
            {card.sublabel && (
              <p className="text-xs text-gray-400 mt-0.5">{card.sublabel}</p>
            )}
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-50">
          <h3 className="text-sm font-semibold text-gray-700">Active Subscriptions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-50">
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Doctor</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Plan</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Renews</th>
              </tr>
            </thead>
            <tbody>
              {data.subscriptionTable.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-400">
                    No active subscriptions
                  </td>
                </tr>
              ) : (
                data.subscriptionTable.map((row) => (
                  <tr key={row.doctorId} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                    <td className="px-6 py-3 font-medium text-gray-900">{row.doctorName}</td>
                    <td className="px-6 py-3 text-gray-500 capitalize">{row.planInterval}</td>
                    <td className="px-6 py-3">
                      <span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full capitalize", statusBadge[row.status] ?? "bg-gray-100 text-gray-500")}>
                        {row.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-gray-500">
                      {row.currentPeriodEnd
                        ? new Date(row.currentPeriodEnd).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                        : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
