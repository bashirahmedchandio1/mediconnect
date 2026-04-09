"use client";

import { motion } from "framer-motion";
import { Calendar, FileText, Video, Heart } from "lucide-react";
import Link from "next/link";
import HealthSummaryCards from "./HealthSummaryCards";
import UpcomingAppointments from "./UpcomingAppointments";
import RecentPrescriptions from "./RecentPrescriptions";
import DoctorSuggestions from "./DoctorSuggestions";
import AIInsightBanner from "./AIInsightBanner";
import SetupChecklist from "./SetupChecklist";

const fadeUp = (i: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay: i * 0.08 },
});

interface PatientDashboardProps {
  name: string;
  stats: {
    totalConsultations: number;
    upcomingAppointments: number;
    activePrescriptions: number;
  };
  recentAppointments: {
    id: string;
    scheduledAt: Date;
    durationMinutes: number;
    type: string;
    status: string;
    reasonForVisit: string | null;
    doctorName: string | null;
    doctorImage: string | null;
    specialty: string | null;
  }[];
  recentPrescriptions: {
    id: string;
    medicationName: string;
    dosage: string;
    frequency: string;
    status: string;
    refillsAllowed: number | null;
    refillsUsed: number | null;
    issuedAt: Date;
    expiresAt: Date | null;
    doctorName: string | null;
  }[];
  suggestedDoctors: {
    userId: string;
    name: string | null;
    image: string | null;
    specialty: string;
    rating: string | null;
    reviewCount: number | null;
    consultationFee: string | null;
  }[];
  insights: {
    id: string;
    type: string;
    title: string;
    content: string;
    actionUrl: string | null;
    priority: string;
  }[];
}

export default function PatientDashboard({
  name,
  stats,
  recentAppointments,
  recentPrescriptions,
  suggestedDoctors,
  insights,
}: PatientDashboardProps) {
  const firstName = name.split(" ")[0];
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Welcome */}
      <motion.div {...fadeUp(0)}>
        <h2 className="text-2xl font-bold text-gray-900">
          {greeting}, {firstName}
        </h2>
        <p className="text-gray-500 text-sm mt-1">
          Here&apos;s an overview of your health activity.
        </p>
      </motion.div>

      {/* Setup checklist (only shows if incomplete) */}
      <SetupChecklist
        hasAppointments={recentAppointments.length > 0 || stats.totalConsultations > 0}
        hasPrescriptions={recentPrescriptions.length > 0}
        hasHealthRecords={false}
      />

      {/* Stats grid */}
      <HealthSummaryCards
        totalConsultations={stats.totalConsultations}
        upcomingAppointments={stats.upcomingAppointments}
        activePrescriptions={stats.activePrescriptions}
      />

      {/* AI Insights */}
      {insights.length > 0 && (
        <motion.div {...fadeUp(5)}>
          <AIInsightBanner insights={insights} />
        </motion.div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Upcoming appointments */}
        <motion.div {...fadeUp(6)} className="lg:col-span-2">
          <UpcomingAppointments appointments={recentAppointments} />
        </motion.div>

        {/* Quick actions */}
        <motion.div {...fadeUp(7)}>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">Quick Actions</h3>
            </div>
            <div className="p-4 space-y-2">
              {[
                { label: "Book Appointment", icon: Calendar, color: "bg-teal-600 hover:bg-teal-700 text-white", href: "/dashboard/patient/find-doctor" },
                { label: "Start Consultation Now", icon: Video, color: "bg-blue-600 hover:bg-blue-700 text-white", href: "/dashboard/patient/consultations" },
                { label: "View Prescriptions", icon: FileText, color: "bg-white hover:bg-gray-50 text-gray-700 border border-gray-200", href: "/dashboard/patient/prescriptions" },
                { label: "Upload Health Record", icon: Heart, color: "bg-white hover:bg-gray-50 text-gray-700 border border-gray-200", href: "/dashboard/patient/health-records" },
              ].map(({ label, icon: Icon, color, href }) => (
                <Link key={label} href={href}>
                  <button
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${color}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {label}
                  </button>
                </Link>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Prescriptions */}
        <motion.div {...fadeUp(8)}>
          <RecentPrescriptions prescriptions={recentPrescriptions} />
        </motion.div>

        {/* Suggested doctors */}
        <motion.div {...fadeUp(9)}>
          <DoctorSuggestions doctors={suggestedDoctors} />
        </motion.div>
      </div>
    </div>
  );
}
