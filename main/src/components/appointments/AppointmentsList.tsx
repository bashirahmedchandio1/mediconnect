"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  Video,
  MessageSquare,
  MapPin,
  Filter,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { format } from "date-fns";
import { cancelAppointment } from "@/app/dashboard/patient/_actions";

interface Appointment {
  id: string;
  scheduledAt: Date;
  durationMinutes: number;
  type: string;
  status: string;
  reasonForVisit: string | null;
  notes: string | null;
  meetingUrl: string | null;
  doctorName: string | null;
  doctorImage: string | null;
  specialty: string | null;
  createdAt: Date;
}

interface AppointmentsListProps {
  appointments: Appointment[];
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
  completed: "bg-blue-50 text-blue-700",
};

function TypeIcon({ type }: { type: string }) {
  switch (type) {
    case "video":
      return <Video className="w-4 h-4" />;
    case "chat":
      return <MessageSquare className="w-4 h-4" />;
    default:
      return <MapPin className="w-4 h-4" />;
  }
}

export default function AppointmentsList({ appointments }: AppointmentsListProps) {
  const [filter, setFilter] = useState<string>("all");
  const [isPending, startTransition] = useTransition();

  const filtered =
    filter === "all"
      ? appointments
      : appointments.filter((a) => a.status === filter);

  function handleCancel(id: string) {
    startTransition(async () => {
      await cancelAppointment(id);
    });
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-gray-400" />
        {["all", "pending", "confirmed", "completed", "cancelled"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === s
                ? "bg-teal-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.map((appt, i) => (
          <motion.div
            key={appt.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center text-xl shrink-0">
                {appt.doctorImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={appt.doctorImage} alt="" className="w-12 h-12 rounded-full object-cover" />
                ) : (
                  "👨‍⚕️"
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-semibold text-gray-900">
                    {appt.doctorName ?? "Doctor"}
                  </h4>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[appt.status] ?? "bg-gray-100 text-gray-600"}`}>
                    {appt.status}
                  </span>
                </div>
                <p className="text-sm text-gray-500">{appt.specialty}</p>
                {appt.reasonForVisit && (
                  <p className="text-sm text-gray-600 mt-1">{appt.reasonForVisit}</p>
                )}
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(appt.scheduledAt), "MMM d, yyyy")}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {format(new Date(appt.scheduledAt), "h:mm a")}
                  </span>
                  <span className="flex items-center gap-1">
                    <TypeIcon type={appt.type} />
                    {appt.type === "video" ? "Video Call" : appt.type === "chat" ? "Chat" : "In-Person"}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                {appt.status !== "cancelled" && appt.status !== "completed" && (
                  <>
                    {appt.type === "video" && (
                      <Link href={`/dashboard/patient/consultations/${appt.id}/room`}>
                        <Button size="sm" className="bg-teal-600 hover:bg-teal-700 text-white text-xs h-8 w-full">
                          Join
                        </Button>
                      </Link>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8 text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => handleCancel(appt.id)}
                      disabled={isPending}
                    >
                      <X className="w-3 h-3 mr-1" /> Cancel
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No appointments found</p>
          <Link href="/dashboard/patient/find-doctor">
            <Button variant="ghost" size="sm" className="text-teal-600 mt-2">
              Book an appointment
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
