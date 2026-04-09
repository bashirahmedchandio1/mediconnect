import { getCRMStats, getAllDoctors } from "@/app/dashboard/admin/_actions";
import { RevenueChart } from "@/components/dashboard/admin/crm/RevenueChart";
import { DollarSign, TrendingUp, Users, Award } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminCrmRevenuePage() {
  const [stats, doctors] = await Promise.all([getCRMStats(), getAllDoctors()]);

  const topDoctors = [...doctors]
    .filter((d) => Number(d.consultationFee ?? 0) > 0)
    .sort((a, b) => Number(b.consultationFee ?? 0) - Number(a.consultationFee ?? 0))
    .slice(0, 5);

  const convertedLeads = stats.leads.find((l) => l.status === "converted")?.count ?? 0;
  const totalLeads = stats.leads.reduce((acc, l) => acc + l.count, 0);

  return (
    <div className="w-full h-full overflow-y-auto">
      <div className="px-6 pt-6 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Revenue & Pipeline</h1>
        <p className="text-gray-500 text-sm mt-1">Platform revenue, lead conversions, and top earners.</p>
      </div>

      <div className="px-6 pb-20 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              label: "Total Consultation Revenue",
              value: `$${stats.totalRevenue.toLocaleString()}`,
              icon: DollarSign,
              color: "emerald",
            },
            {
              label: "Converted Leads",
              value: String(convertedLeads),
              icon: TrendingUp,
              color: "blue",
            },
            {
              label: "Conversion Rate",
              value: totalLeads > 0 ? `${Math.round((convertedLeads / totalLeads) * 100)}%` : "0%",
              icon: Users,
              color: "purple",
            },
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-3xl border border-gray-100 p-5 flex items-start justify-between shadow-sm">
              <div>
                <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">{stat.label}</p>
                <p className="text-2xl font-black text-gray-900">{stat.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 bg-${stat.color}-50`}>
                <stat.icon className={`w-5 h-5 text-${stat.color}-600`} />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Revenue Chart */}
          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm">
            <h2 className="text-base font-bold text-gray-900 mb-4">Monthly Revenue Trend</h2>
            <RevenueChart />
          </div>

          {/* Top Doctors */}
          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" /> Top Earning Doctors
            </h2>
            {topDoctors.length === 0 ? (
              <p className="text-sm text-gray-400 py-8 text-center border border-dashed rounded-xl">No doctor data available.</p>
            ) : (
              <div className="space-y-3">
                {topDoctors.map((doc, i) => (
                  <div key={doc.userId} className="flex items-center gap-3">
                    <span className="w-6 text-xs font-bold text-gray-400">#{i + 1}</span>
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 text-blue-700 font-bold text-xs">
                      {doc.name?.charAt(0).toUpperCase() ?? "D"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{doc.name}</p>
                      <p className="text-xs text-gray-400 truncate">{doc.specialty}</p>
                    </div>
                    <span className="text-sm font-bold text-emerald-600">
                      ${Number(doc.consultationFee ?? 0).toFixed(0)}/session
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
