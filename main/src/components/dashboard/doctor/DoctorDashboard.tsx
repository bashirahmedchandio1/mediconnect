"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Users,
  Calendar,
  Video,
  ClipboardList,
  ArrowRight,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Types ───────────────────────────────────────────────────────────────────

interface ScheduleItem {
  id: string;
  scheduledAt: Date;
  type: string;
  status: string;
  reasonForVisit: string | null;
  patientName: string | null;
}

interface RefillItem {
  id: string;
  medicationName: string;
  dosage: string;
  patientName: string | null;
}

interface DashboardData {
  patientsToday: number;
  appointmentsThisWeek: number;
  pendingRefills: number;
  rating: string;
  todaySchedule: ScheduleItem[];
  pendingRefillList: RefillItem[];
}

interface DoctorDashboardProps {
  name: string;
  data?: DashboardData;
}

// ─── Mock data (shown for admin preview or until real data loads) ─────────────

const MOCK_SCHEDULE = [
  { id: "m1", scheduledAt: new Date(), type: "video", status: "completed",  patientName: "Emma Johnson",  reasonForVisit: "Follow-up" },
  { id: "m2", scheduledAt: new Date(), type: "video", status: "completed",  patientName: "Carlos Mendez", reasonForVisit: "New patient" },
  { id: "m3", scheduledAt: new Date(), type: "video", status: "confirmed",  patientName: "Aisha Patel",   reasonForVisit: "Consultation" },
  { id: "m4", scheduledAt: new Date(), type: "video", status: "confirmed",  patientName: "Mark Wilson",   reasonForVisit: "Follow-up" },
  { id: "m5", scheduledAt: new Date(), type: "video", status: "pending",    patientName: "Sarah Kim",     reasonForVisit: "New patient" },
];

const MOCK_REFILLS = [
  { id: "r1", patientName: "Carlos Mendez", medicationName: "Metformin",   dosage: "500mg" },
  { id: "r2", patientName: "Emma Johnson",  medicationName: "Lisinopril",  dosage: "10mg" },
  { id: "r3", patientName: "Robert Davis",  medicationName: "Amoxicillin", dosage: "500mg" },
  { id: "r4", patientName: "Linda Nguyen",  medicationName: "Omeprazole",  dosage: "20mg" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fadeUp = (i: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay: i * 0.08 },
});

function formatTime(date: Date) {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function DoctorDashboard({ name, data }: DoctorDashboardProps) {
  const firstName = name.split(" ")[0];
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const schedule = data?.todaySchedule ?? MOCK_SCHEDULE;
  const refills = data?.pendingRefillList ?? MOCK_REFILLS;
  const upcoming = schedule.filter((s) => s.status === "confirmed" || s.status === "pending").length;

  const stats = [
    {
      label: "Patients Today",
      value: data ? String(data.patientsToday) : "—",
      icon: Users,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Appointments This Week",
      value: data ? String(data.appointmentsThisWeek) : "—",
      icon: Calendar,
      color: "bg-teal-50 text-teal-600",
    },
    {
      label: "Pending Refills",
      value: data ? String(data.pendingRefills) : "—",
      icon: ClipboardList,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Avg. Rating",
      value: data ? (Number(data.rating) > 0 ? Number(data.rating).toFixed(1) : "—") : "—",
      icon: Star,
      color: "bg-amber-50 text-amber-600",
    },
  ];

  const quickActions = [
    { label: "Start Next Consultation", icon: Video,         color: "bg-blue-600 hover:bg-blue-700 text-white",                                     href: "/dashboard/doctor/consultations" },
    { label: "Manage Availability",     icon: Calendar,      color: "bg-teal-600 hover:bg-teal-700 text-white",                                      href: "/dashboard/doctor/schedule" },
    { label: "Issue Prescription",      icon: ClipboardList, color: "bg-white hover:bg-gray-50 text-gray-700 border border-gray-200",                href: "/dashboard/doctor/prescriptions" },
    { label: "View My Patients",        icon: Users,         color: "bg-white hover:bg-gray-50 text-gray-700 border border-gray-200",                href: "/dashboard/doctor/patients" },
    { label: "View Analytics",          icon: TrendingUp,    color: "bg-white hover:bg-gray-50 text-gray-700 border border-gray-200",                href: "/dashboard/doctor/earnings" },
  ];

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Welcome */}
      <motion.div {...fadeUp(0)}>
        <h2 className="text-2xl font-bold text-gray-900">
          {greeting}, Dr. {firstName} 🩺
        </h2>
        <p className="text-gray-500 text-sm mt-1">
          {data ? (
            <>
              You have{" "}
              <span className="text-blue-600 font-semibold">{upcoming} upcoming</span>{" "}
              appointment{upcoming !== 1 ? "s" : ""} today.
            </>
          ) : (
            "Welcome to your doctor dashboard."
          )}
        </p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} {...fadeUp(i + 1)}>
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <div
                className={`w-9 h-9 rounded-xl ${stat.color} flex items-center justify-center mb-3`}
              >
                <stat.icon className="w-4.5 h-4.5" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Today's schedule */}
        <motion.div {...fadeUp(5)} className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-bold text-gray-900">Today&apos;s Schedule</h3>
              <Link href="/dashboard/doctor/appointments">
                <Button variant="ghost" size="sm" className="text-blue-600 text-xs gap-1">
                  Full calendar <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {schedule.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-gray-400">
                  No appointments scheduled for today.
                </p>
              ) : (
                schedule.map((appt) => (
                  <div
                    key={appt.id}
                    className="px-5 py-3.5 flex items-center gap-4"
                  >
                    <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-sm shrink-0">
                      🧑‍💻
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 text-sm">
                        {appt.patientName ?? "Patient"}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {appt.type} · {appt.reasonForVisit ?? "No reason provided"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="flex items-center gap-1 text-xs text-gray-600 justify-end">
                        <Clock className="w-3 h-3" />
                        {formatTime(appt.scheduledAt)}
                      </div>
                      <span
                        className={`mt-0.5 inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                          appt.status === "completed"
                            ? "bg-gray-100 text-gray-500"
                            : appt.status === "pending"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {appt.status === "completed" ? (
                          <>
                            <CheckCircle className="w-3 h-3" /> Done
                          </>
                        ) : appt.status === "pending" ? (
                          <>
                            <Clock className="w-3 h-3" /> Pending
                          </>
                        ) : (
                          <>
                            <Video className="w-3 h-3" /> Confirmed
                          </>
                        )}
                      </span>
                    </div>
                    {(appt.status === "confirmed" || appt.status === "pending") && (
                      <Link href={`/dashboard/doctor/appointments`}>
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white border-0 text-xs h-8 shrink-0"
                        >
                          View
                        </Button>
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </motion.div>

        {/* Quick actions */}
        <motion.div {...fadeUp(6)}>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">Quick Actions</h3>
            </div>
            <div className="p-4 space-y-2">
              {quickActions.map(({ label, icon: Icon, color, href }) => (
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

      {/* Pending refills */}
      <motion.div {...fadeUp(7)}>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-900">Pending Refill Requests</h3>
            <Link href="/dashboard/doctor/prescriptions">
              <Button variant="ghost" size="sm" className="text-blue-600 text-xs gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Button>
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {refills.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-gray-400">
                No pending refill requests.
              </p>
            ) : (
              refills.map((rx) => (
                <div
                  key={rx.id}
                  className="px-5 py-3.5 flex items-center gap-4"
                >
                  <ClipboardList className="w-4 h-4 text-gray-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">
                      {rx.patientName ?? "Patient"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {rx.medicationName} {rx.dosage}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700 text-white border-0 text-xs h-8"
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8 border-gray-200 text-gray-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
