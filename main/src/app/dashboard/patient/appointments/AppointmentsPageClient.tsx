"use client";

import { useState, useTransition } from "react";
import { format, isPast } from "date-fns";
import {
  Calendar,
  Clock,
  Video,
  MessageSquare,
  MapPin,
  Filter,
  X,
  CreditCard,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cancelAppointment } from "../_actions";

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

interface AppointmentsPageClientProps {
  appointments: Appointment[];
  paymentStatus?: "success" | "cancelled" | null;
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  pending_payment: "bg-orange-50 text-orange-700",
  confirmed: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-600",
  completed: "bg-gray-100 text-gray-500",
};

const statusLabels: Record<string, string> = {
  pending: "Pending",
  pending_payment: "Awaiting Payment",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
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

export default function AppointmentsPageClient({
  appointments,
  paymentStatus,
}: AppointmentsPageClientProps) {
  const [filter, setFilter] = useState<string>("all");
  const [isPending, startTransition] = useTransition();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);

  const filtered =
    filter === "all"
      ? appointments
      : filter === "upcoming"
      ? appointments.filter(
          (a) =>
            !isPast(new Date(a.scheduledAt)) &&
            (a.status === "pending" || a.status === "confirmed" || a.status === "pending_payment")
        )
      : appointments.filter((a) => a.status === filter);

  function handleCancel(id: string) {
    startTransition(async () => {
      await cancelAppointment(id);
    });
  }

  async function handlePayNow(appointmentId: string) {
    setPayingId(appointmentId);
    setPayError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "consultation", appointmentId }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setPayError(err?.error ?? "Could not start payment. Please try again.");
        return;
      }

      const { url } = await res.json();
      if (url) window.location.href = url;
    } catch {
      setPayError("Network error. Please try again.");
    } finally {
      setPayingId(null);
    }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Payment result banners */}
      {paymentStatus === "success" && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
          <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-green-800">Payment successful!</p>
            <p className="text-xs text-green-600">Your appointment is confirmed. Check your email for details.</p>
          </div>
        </div>
      )}
      {paymentStatus === "cancelled" && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Payment was not completed</p>
            <p className="text-xs text-amber-600">Your appointment is still reserved. Click &ldquo;Pay Now&rdquo; to complete payment.</p>
          </div>
        </div>
      )}

      {payError && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <p className="text-sm text-red-700">{payError}</p>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-gray-400" />
        {["all", "upcoming", "pending_payment", "confirmed", "completed", "cancelled"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === f
                ? "bg-teal-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {f === "pending_payment"
              ? "Awaiting Payment"
              : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Appointments list */}
      <div className="space-y-3">
        {filtered.map((appt) => {
          const past = isPast(new Date(appt.scheduledAt));
          const awaitingPayment = appt.status === "pending_payment";
          return (
            <div
              key={appt.id}
              className={`bg-white rounded-2xl border shadow-sm p-5 flex items-center gap-4 ${
                awaitingPayment ? "border-orange-200" : "border-gray-100"
              }`}
            >
              <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center shrink-0">
                {appt.doctorImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={appt.doctorImage}
                    alt=""
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <span className="text-xl">👨‍⚕️</span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-gray-900">
                    {appt.doctorName ?? "Doctor"}
                  </p>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      statusColors[appt.status] ?? "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {statusLabels[appt.status] ?? appt.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500">{appt.specialty}</p>
                {appt.reasonForVisit && (
                  <p className="text-xs text-gray-400 mt-1 truncate">
                    {appt.reasonForVisit}
                  </p>
                )}
              </div>

              <div className="text-right shrink-0 space-y-1">
                <div className="flex items-center gap-1 text-sm text-gray-600 justify-end">
                  <Calendar className="w-3.5 h-3.5" />
                  {format(new Date(appt.scheduledAt), "MMM d, yyyy")}
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-500 justify-end">
                  <Clock className="w-3 h-3" />
                  {format(new Date(appt.scheduledAt), "h:mm a")} ·{" "}
                  {appt.durationMinutes}min
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-500 justify-end">
                  <TypeIcon type={appt.type} />
                  {appt.type === "video"
                    ? "Video Call"
                    : appt.type === "chat"
                    ? "Chat"
                    : "In-Person"}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 shrink-0">
                {/* Pay Now for pending_payment */}
                {awaitingPayment && !past && (
                  <Button
                    size="sm"
                    className="bg-orange-500 hover:bg-orange-600 text-white text-xs h-8"
                    onClick={() => handlePayNow(appt.id)}
                    disabled={payingId === appt.id}
                  >
                    <CreditCard className="w-3 h-3 mr-1" />
                    {payingId === appt.id ? "Loading..." : "Pay Now"}
                  </Button>
                )}

                {appt.type === "video" &&
                  !past &&
                  appt.status === "confirmed" && (
                    <Link
                      href={`/dashboard/patient/consultations/${appt.id}/room`}
                    >
                      <Button
                        size="sm"
                        className="bg-teal-600 hover:bg-teal-700 text-white text-xs h-8 w-full"
                      >
                        Join
                      </Button>
                    </Link>
                  )}

                {!past &&
                  appt.status !== "cancelled" &&
                  appt.status !== "completed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8 text-red-500 border-red-200 hover:bg-red-50"
                      onClick={() => handleCancel(appt.id)}
                      disabled={isPending}
                    >
                      <X className="w-3 h-3 mr-1" /> Cancel
                    </Button>
                  )}

                <Link href={`/dashboard/patient/appointments/${appt.id}`}>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs h-8 w-full text-gray-500"
                  >
                    Details
                  </Button>
                </Link>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <Calendar className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">No appointments found</p>
            <Link href="/dashboard/patient/find-doctor">
              <Button
                variant="outline"
                className="mt-4 text-teal-600 border-teal-200"
              >
                Book an Appointment
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
