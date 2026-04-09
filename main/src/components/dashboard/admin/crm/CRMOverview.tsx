"use client";

import { useState } from "react";
import { Users, Target, Activity, TrendingUp } from "lucide-react";
import { LeadsKanban } from "./LeadsKanban";
import { LeadDetail } from "./LeadDetail";
import { RevenueChart } from "./RevenueChart";

interface CRMOverviewProps {
  initialStats: {
    leads: { status: string; count: number }[];
    totalRevenue: number;
  };
}

export default function CRMOverview({ initialStats }: CRMOverviewProps) {
  const [selectedLead, setSelectedLead] = useState<string | null>(null);

  const activeLeads = initialStats.leads.reduce((acc, curr) => acc + curr.count, 0);
  const qualifiedLeads = initialStats.leads.find(l => l.status === "qualified")?.count || 0;
  const conversionRate = activeLeads > 0 ? Math.round((qualifiedLeads / activeLeads) * 100) : 0;

  return (
    <div className="p-6 space-y-6">
      {/* Top Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "Active Leads", value: String(activeLeads), icon: Users },
          { label: "Qualified", value: String(qualifiedLeads), icon: Target },
          { label: "Conversion Rate", value: `${conversionRate}%`, icon: Activity },
          { label: "Pipeline Value", value: `$${initialStats.totalRevenue.toLocaleString()}`, icon: TrendingUp },
        ].map((stat, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 flex items-start justify-between">
            <div>
              <p className="text-gray-500 text-xs font-medium mb-1">{stat.label}</p>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
              <stat.icon className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Kanban Board */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-gray-100 p-5 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Lead Pipeline</h2>
            <button className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
              Add Lead
            </button>
          </div>
          <LeadsKanban onSelectLead={setSelectedLead} />
        </div>

        {/* Side Panel Stats (Revenue) */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Revenue Trend</h2>
          <RevenueChart />
          
          <div className="mt-8 border-t border-gray-100 pt-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">Top Converting Sources</h3>
            <div className="space-y-4">
              {[
                { source: "Paid Ads", value: "45%" },
                { source: "Organic Search", value: "30%" },
                { source: "Referrals", value: "15%" },
                { source: "Direct", value: "10%" },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{item.source}</span>
                  <span className="font-semibold text-gray-900">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {selectedLead && (
        <LeadDetail leadId={selectedLead} onClose={() => setSelectedLead(null)} />
      )}
    </div>
  );
}
