"use client";

import { motion } from "framer-motion";
import { Video, Calendar, FileText, Heart } from "lucide-react";

interface HealthSummaryCardsProps {
  totalConsultations: number;
  upcomingAppointments: number;
  activePrescriptions: number;
}

const fadeUp = (i: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay: i * 0.08 },
});

export default function HealthSummaryCards({
  totalConsultations,
  upcomingAppointments,
  activePrescriptions,
}: HealthSummaryCardsProps) {
  const stats = [
    { label: "Total Consultations", value: String(totalConsultations), icon: Video, color: "bg-teal-50 text-teal-600" },
    { label: "Upcoming Appointments", value: String(upcomingAppointments), icon: Calendar, color: "bg-blue-50 text-blue-600" },
    { label: "Active Prescriptions", value: String(activePrescriptions), icon: FileText, color: "bg-indigo-50 text-indigo-600" },
    { label: "Health Score", value: "—", icon: Heart, color: "bg-rose-50 text-rose-600" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <motion.div key={stat.label} {...fadeUp(i + 1)}>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className={`w-9 h-9 rounded-xl ${stat.color} flex items-center justify-center mb-3`}>
              <stat.icon className="w-4.5 h-4.5" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
