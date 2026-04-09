"use client";

import { useTransition } from "react";
import { Calendar, Clock, Video, MessageSquare, MapPin, User, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { format } from "date-fns";
import { cancelAppointment, rescheduleAppointment } from "@/app/dashboard/patient/_actions";

interface AppointmentDetailProps {
  appointment: {
    id: string;
    scheduledAt: Date;
    durationMinutes: number;
    type: string;
    status: string;
    reasonForVisit: string | null;
    notes: string | null;
    meetingUrl: string | null;
    doctorId: string;
    doctorName: string | null;
    doctorImage: string | null;
    specialty: string | null;
    createdAt: Date;
  };
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  completed: "bg-blue-50 text-blue-700 border-blue-200",
};

export default function AppointmentDetail({ appointment }: AppointmentDetailProps) {
  const [isPending, startTransition] = useTransition();

  function handleCancel() {
    startTransition(async () => {
      await cancelAppointment(appointment.id);
    });
  }

  const isActive = appointment.status !== "cancelled" && appointment.status !== "completed";

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Doctor info */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center text-2xl shrink-0">
              {appointment.doctorImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={appointment.doctorImage} alt="" className="w-16 h-16 rounded-full object-cover" />
              ) : (
                "👨‍⚕️"
              )}
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                {appointment.doctorName ?? "Doctor"}
              </h3>
              <p className="text-sm text-gray-500">{appointment.specialty}</p>
              <span className={`mt-1 inline-block text-xs font-medium px-2.5 py-1 rounded-full border ${statusColors[appointment.status]}`}>
                {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
              </span>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-400">Date</p>
                <p className="text-sm font-medium text-gray-900">
                  {format(new Date(appointment.scheduledAt), "EEEE, MMMM d, yyyy")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-400">Time</p>
                <p className="text-sm font-medium text-gray-900">
                  {format(new Date(appointment.scheduledAt), "h:mm a")} ({appointment.durationMinutes} min)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {appointment.type === "video" ? (
                <Video className="w-5 h-5 text-gray-400" />
              ) : appointment.type === "chat" ? (
                <MessageSquare className="w-5 h-5 text-gray-400" />
              ) : (
                <MapPin className="w-5 h-5 text-gray-400" />
              )}
              <div>
                <p className="text-xs text-gray-400">Type</p>
                <p className="text-sm font-medium text-gray-900">
                  {appointment.type === "video" ? "Video Call" : appointment.type === "chat" ? "Chat" : "In-Person"}
                </p>
              </div>
            </div>
          </div>

          {appointment.reasonForVisit && (
            <div className="pt-4 border-t border-gray-100">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-400">Reason for Visit</p>
                  <p className="text-sm text-gray-700 mt-0.5">{appointment.reasonForVisit}</p>
                </div>
              </div>
            </div>
          )}

          {appointment.notes && (
            <div className="pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-1">Notes</p>
              <p className="text-sm text-gray-700">{appointment.notes}</p>
            </div>
          )}
        </div>

        {/* Actions */}
        {isActive && (
          <div className="p-6 border-t border-gray-100 flex gap-3">
            {appointment.type === "video" && (
              <Link href={`/dashboard/patient/consultations/${appointment.id}/room`}>
                <Button className="bg-teal-600 hover:bg-teal-700 text-white">
                  <Video className="w-4 h-4 mr-2" /> Join Video Call
                </Button>
              </Link>
            )}
            <Button
              variant="outline"
              className="text-red-600 border-red-200 hover:bg-red-50"
              onClick={handleCancel}
              disabled={isPending}
            >
              Cancel Appointment
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
