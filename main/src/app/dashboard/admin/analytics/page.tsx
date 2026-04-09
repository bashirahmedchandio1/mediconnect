import {
  Users,
  UserCircle,
  Calendar,
  MessageSquare,
  TrendingUp,
  CheckCircle,
  DollarSign,
  TicketCheck,
} from "lucide-react";
import { AppointmentVolumeChart } from "@/components/dashboard/admin/analytics/AppointmentVolumeChart";
import { UserGrowthChart } from "@/components/dashboard/admin/analytics/UserGrowthChart";
import { RevenueChart } from "@/components/dashboard/admin/analytics/RevenueChart";
import { SpecialtyDistribution } from "@/components/dashboard/admin/analytics/SpecialtyDistribution";
import { TicketMetricsChart } from "@/components/dashboard/admin/analytics/TicketMetricsChart";
import { PaymentMetrics } from "@/components/dashboard/admin/analytics/PaymentMetrics";
import {
  getAnalyticsOverview,
  getAnalyticsKPIs,
  getTicketMetrics,
} from "@/app/dashboard/admin/_actions";
import { requireAdmin } from "@/lib/auth-guards";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { consultationPayments, doctorSubscriptions, user } from "@/lib/db/schema";
import { eq, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function getPaymentMetrics() {
  const allSubs = await db
    .select({ status: doctorSubscriptions.status, planInterval: doctorSubscriptions.planInterval })
    .from(doctorSubscriptions);

  const MONTHLY_PRICE = Number(process.env.STRIPE_MONTHLY_PRICE_AMOUNT ?? 9900) / 100;
  const ANNUAL_PRICE = Number(process.env.STRIPE_ANNUAL_PRICE_AMOUNT ?? 99000) / 100;
  const activeSubs = allSubs.filter((s) => s.status === "active" || s.status === "trialing");
  const mrr = activeSubs.reduce((sum, s) => {
    if (s.planInterval === "annual") return sum + ANNUAL_PRICE / 12;
    return sum + MONTHLY_PRICE;
  }, 0);

  const payments = await db.select().from(consultationPayments);
  const succeeded = payments.filter((p) => p.status === "succeeded" || p.status === "refunded");
  const refunded = payments.filter((p) => p.status === "refunded");
  const failed = payments.filter((p) => p.status === "failed");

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

  return {
    subscriptions: {
      activeCount: allSubs.filter((s) => s.status === "active").length,
      trialingCount: allSubs.filter((s) => s.status === "trialing").length,
      pastDueCount: allSubs.filter((s) => s.status === "past_due").length,
      cancelledThisPeriod: allSubs.filter((s) => s.status === "cancelled").length,
      mrr: Math.round(mrr * 100) / 100,
    },
    consultations: {
      totalRevenue: Math.round(succeeded.reduce((sum, p) => sum + Number(p.amount), 0) * 100) / 100,
      totalCount: succeeded.length,
      refundedCount: refunded.length,
      refundedAmount: Math.round(refunded.reduce((sum, p) => sum + Number(p.refundAmount ?? 0), 0) * 100) / 100,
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
  };
}

export default async function AdminAnalyticsPage() {
  const session = await requireAdmin();
  if (!session) redirect("/sign-in");

  const [stats, kpis, ticketMetrics, paymentMetrics] = await Promise.all([
    getAnalyticsOverview(),
    getAnalyticsKPIs(),
    getTicketMetrics(),
    getPaymentMetrics(),
  ]);

  return (
    <div className="w-full h-full overflow-y-auto">
      <div className="px-6 pt-6 mb-6 flex items-center justify-between">
        <div className="text-blue-600">
          <h1 className="text-2xl font-bold text-gray-900">Analytics &amp; Reports</h1>
          <p className="text-gray-500 text-sm mt-1">
            Platform KPIs, user growth, revenue, and appointment volumes.
          </p>
        </div>
        <a href="/api/admin/reports/platform" download>
          <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition-colors shadow-lg shadow-blue-100 border-0">
            Export Full Report
          </button>
        </a>
      </div>

      <div className="px-6 pb-6 space-y-6">
        {/* Primary KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {[
            { label: "Total Patients", value: stats.patients, icon: Users, color: "blue" },
            { label: "Total Doctors", value: stats.doctors, icon: UserCircle, color: "emerald" },
            { label: "Appointments", value: stats.appointments, icon: Calendar, color: "purple" },
            { label: "Consultations", value: stats.consultations, icon: MessageSquare, color: "amber" },
            { label: "Active Leads", value: stats.activeLeads, icon: TrendingUp, color: "rose" },
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-white rounded-3xl border border-gray-100 p-5 flex items-start justify-between shadow-sm"
            >
              <div>
                <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">
                  {stat.label}
                </p>
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-black text-gray-900">{stat.value}</p>
                </div>
              </div>
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 bg-${stat.color}-50`}
              >
                <stat.icon className={`w-5 h-5 text-${stat.color}-600`} />
              </div>
            </div>
          ))}
        </div>

        {/* Secondary KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              label: "Appointment Completion Rate",
              value: `${kpis.appointmentCompletionRate}%`,
              icon: CheckCircle,
              color: "emerald",
              sub: "of all appointments completed",
            },
            {
              label: "Total Revenue This Month",
              value: `$${kpis.totalRevenueThisMonth.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
              icon: DollarSign,
              color: "green",
              sub: "from completed appointments",
            },
            {
              label: "Ticket Resolution Rate",
              value: `${kpis.ticketResolutionRate}%`,
              icon: TicketCheck,
              color: "blue",
              sub: "of support tickets resolved",
            },
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-white rounded-3xl border border-gray-100 p-5 flex items-start justify-between shadow-sm"
            >
              <div>
                <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">
                  {stat.label}
                </p>
                <p className="text-2xl font-black text-gray-900">{stat.value}</p>
                <p className="text-gray-400 text-xs mt-1">{stat.sub}</p>
              </div>
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 bg-${stat.color}-50`}
              >
                <stat.icon className={`w-5 h-5 text-${stat.color}-600`} />
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row 1: Appointment Volume + User Growth */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <AppointmentVolumeChart />
          <UserGrowthChart />
        </div>

        {/* Charts Row 2: Revenue + Specialty Distribution */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <RevenueChart />
          <SpecialtyDistribution data={kpis.specialtyDistribution} />
        </div>

        {/* Charts Row 3: Ticket Metrics (full width) */}
        <TicketMetricsChart data={ticketMetrics} />

        {/* Payment & Subscription Metrics */}
        <div className="pb-20">
          <div className="mb-4">
            <h2 className="text-base font-bold text-gray-900">Billing & Revenue</h2>
            <p className="text-xs text-gray-400 mt-0.5">Subscription MRR and consultation payment analytics.</p>
          </div>
          <PaymentMetrics data={paymentMetrics} />
        </div>
      </div>
    </div>
  );
}
