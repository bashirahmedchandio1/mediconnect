"use client";

import { motion } from "framer-motion";
import { Clock, Video, ArrowRight, MessageSquare, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { format, isToday, isTomorrow } from "date-fns";

interface Appointment {
  id: string;
  scheduledAt: Date;
  durationMinutes: number;
  type: string;
  status: string;
  reasonForVisit: string | null;
  doctorName: string | null;
  doctorImage: string | null;
  specialty: string | null;
}

interface UpcomingAppointmentsProps {
  appointments: Appointment[];
}

function formatDate(date: Date) {
  const d = new Date(date);
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "MMM d");
}

function TypeIcon({ type }: { type: string }) {
  switch (type) {
    case "video":
      return <Video className="w-3 h-3" />;
    case "chat":
      return <MessageSquare className="w-3 h-3" />;
    default:
      return <MapPin className="w-3 h-3" />;
  }
}

export default function UpcomingAppointments({ appointments }: UpcomingAppointmentsProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h3 className="font-bold text-gray-900">Upcoming Appointments</h3>
        <Link href="/dashboard/patient/appointments">
          <Button variant="ghost" size="sm" className="text-teal-600 text-xs gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Button>
        </Link>
      </div>
      <div className="divide-y divide-gray-50">
        {appointments.map((appt) => (
          <div key={appt.id} className="px-5 py-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center text-lg shrink-0">
              {appt.doctorImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={appt.doctorImage} alt="" className="w-10 h-10 rounded-full object-cover" />
              ) : (
                "👨‍⚕️"
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 text-sm">
                {appt.doctorName ?? "Doctor"}
              </p>
              <p className="text-xs text-gray-500">{appt.specialty ?? "Specialist"}</p>
            </div>
            <div className="text-right shrink-0">
              <div className="flex items-center gap-1 text-xs text-gray-600 justify-end">
                <Clock className="w-3 h-3" />
                {formatDate(appt.scheduledAt)} · {format(new Date(appt.scheduledAt), "h:mm a")}
              </div>
              <span className="mt-1 inline-flex items-center gap-1 text-xs bg-teal-50 text-teal-700 font-medium px-2 py-0.5 rounded-full">
                <TypeIcon type={appt.type} />
                {appt.type === "video" ? "Video Call" : appt.type === "chat" ? "Chat" : "In-Person"}
              </span>
            </div>
            {appt.type === "video" && (
              <Link href={`/dashboard/patient/consultations/${appt.id}/room`}>
                <Button
                  size="sm"
                  className="bg-teal-600 hover:bg-teal-700 text-white border-0 text-xs h-8 shrink-0"
                >
                  Join
                </Button>
              </Link>
            )}
          </div>
        ))}
      </div>
      {appointments.length === 0 && (
        <div className="text-center py-8">
          <p className="text-sm text-gray-400">No upcoming appointments</p>
          <Link href="/dashboard/patient/find-doctor">
            <Button variant="ghost" size="sm" className="text-teal-600 text-xs mt-2">
              Book your first appointment
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
