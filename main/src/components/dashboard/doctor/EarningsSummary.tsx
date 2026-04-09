"use client";

import { 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  ArrowUpRight, 
  ArrowDownRight,
  User,
  Clock,
  Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Earning {
  id: string;
  patientName: string | null;
  completedAt: Date | null;
  amount: number;
}

interface EarningsSummaryProps {
  data: {
    totalEarnings: number;
    completedAppointments: number;
    consultationFee: number;
    recentEarnings: Earning[];
  };
}

export default function EarningsSummary({ data }: EarningsSummaryProps) {
  const stats = [
    {
      label: "Total Earnings",
      value: `$${data.totalEarnings.toLocaleString()}`,
      description: "Net revenue from consultations",
      icon: DollarSign,
      color: "bg-emerald-50 text-emerald-600",
      trend: "+12.5% from last month",
      isPositive: true,
    },
    {
      label: "Consultations",
      value: String(data.completedAppointments),
      description: "Completed appointments",
      icon: Calendar,
      color: "bg-blue-50 text-blue-600",
      trend: "+4 this week",
      isPositive: true,
    },
    {
      label: "Consultation Fee",
      value: `$${data.consultationFee}`,
      description: "Your current standard rate",
      icon: TrendingUp,
      color: "bg-purple-50 text-purple-600",
      trend: "Consistent",
      isPositive: null,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <Card key={i} className="border-gray-100 shadow-sm rounded-3xl overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0", stat.color)}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <div className="text-right">
                  {stat.isPositive !== null && (
                    <div className={cn(
                      "inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full",
                      stat.isPositive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                    )}>
                      {stat.isPositive ? <ArrowUpRight className="w-3 h-3 mr-0.5" /> : <ArrowDownRight className="w-3 h-3 mr-0.5" />}
                      {stat.trend}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <p className="text-3xl font-black text-gray-900">{stat.value}</p>
                <p className="text-sm font-bold text-gray-900 mt-1">{stat.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{stat.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Earnings Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900">Recent Consultations</h3>
          <a href="/api/reports/doctor/earnings" download>
            <Button variant="outline" size="sm" className="rounded-xl border-gray-100 text-xs font-bold text-gray-500 gap-2">
              <Download className="w-3.5 h-3.5" />
              Export History
            </Button>
          </a>
        </div>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          {data.recentEarnings.length === 0 ? (
            <div className="py-20 text-center italic text-gray-400">
              No recent earnings to display.
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-50">
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Patient</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Date & Time</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.recentEarnings.map((earning) => (
                  <tr key={earning.id} className="hover:bg-gray-50/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0 border border-blue-100">
                          <User className="w-4 h-4" />
                        </div>
                        <p className="font-bold text-gray-900 text-sm">{earning.patientName || "Anonymous"}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        {earning.completedAt ? new Date(earning.completedAt).toLocaleString("en-US", { 
                          month: "short", 
                          day: "numeric", 
                          hour: "numeric", 
                          minute: "2-digit" 
                        }) : "N/A"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-1.5 px-2 px-1 rounded-lg text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700">
                        Paid
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <p className="font-black text-gray-900 text-sm">+${earning.amount}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";
