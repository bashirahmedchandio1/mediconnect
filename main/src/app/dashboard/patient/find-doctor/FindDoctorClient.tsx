"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Star,
  Clock,
  Globe,
  DollarSign,
  Calendar,
  Video,
  MessageSquare,
  MapPin,
  X,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createAppointment, searchDoctors } from "../_actions";
import { useRouter } from "next/navigation";

interface Doctor {
  userId: string;
  specialty: string;
  bio: string | null;
  yearsExperience: number | null;
  languages: string[] | null;
  consultationFee: string | null;
  rating: string | null;
  reviewCount: number | null;
  availabilityJson: Record<string, { start: string; end: string }[]> | null;
  name: string | null;
  image: string | null;
}

interface FindDoctorClientProps {
  doctors: Doctor[];
  specialties: string[];
}

export default function FindDoctorClient({
  doctors: initialDoctors,
  specialties,
}: FindDoctorClientProps) {
  const router = useRouter();
  const [doctors, setDoctors] = useState(initialDoctors);
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [bookingStep, setBookingStep] = useState(0); // 0=browse, 1=select date/time, 2=confirm
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedType, setSelectedType] = useState<"video" | "chat" | "in-person">("video");
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isSearching, startSearch] = useTransition();

  function handleSearch() {
    startSearch(async () => {
      const results = await searchDoctors({
        search: search || undefined,
        specialty: specialty || undefined,
      });
      setDoctors(results);
    });
  }

  const [bookingError, setBookingError] = useState<string | null>(null);

  function handleBook() {
    if (!selectedDoctor || !selectedDate || !selectedTime) return;
    setBookingError(null);

    startTransition(async () => {
      const scheduledAt = new Date(`${selectedDate}T${selectedTime}`);
      const appointmentId = await createAppointment({
        doctorId: selectedDoctor.userId,
        scheduledAt,
        type: selectedType,
        reasonForVisit: reason || undefined,
      });

      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "consultation", appointmentId }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setBookingError(err?.error ?? "Could not start payment. Please try again.");
        return;
      }

      const { url } = await res.json();
      if (url) {
        window.location.href = url;
      } else {
        router.push("/dashboard/patient/appointments");
      }
    });
  }

  // Generate next 7 days for date selection
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d.toISOString().split("T")[0];
  });

  const timeSlots = [
    "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
    "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
    "16:00", "16:30",
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Search bar */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or specialty..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>
        <select
          value={specialty}
          onChange={(e) => {
            setSpecialty(e.target.value);
            setTimeout(handleSearch, 0);
          }}
          className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
        >
          <option value="">All Specialties</option>
          {specialties.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <Button
          onClick={handleSearch}
          disabled={isSearching}
          className="bg-teal-600 hover:bg-teal-700 text-white"
        >
          Search
        </Button>
      </div>

      {/* Doctor cards grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {doctors.map((doc, i) => (
          <motion.div
            key={doc.userId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
          >
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center text-xl shrink-0 overflow-hidden">
                {doc.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={doc.image} alt="" className="w-14 h-14 rounded-full object-cover" />
                ) : (
                  "👩‍⚕️"
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-gray-900">{doc.name}</h4>
                <p className="text-sm text-teal-600 font-medium">{doc.specialty}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                  <span className="flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {Number(doc.rating ?? 0).toFixed(1)} ({doc.reviewCount ?? 0})
                  </span>
                  {doc.yearsExperience && (
                    <span className="flex items-center gap-0.5">
                      <Clock className="w-3 h-3" />
                      {doc.yearsExperience}y exp
                    </span>
                  )}
                  {doc.consultationFee && (
                    <span className="flex items-center gap-0.5">
                      <DollarSign className="w-3 h-3" />
                      {doc.consultationFee}
                    </span>
                  )}
                </div>
                {doc.languages && doc.languages.length > 0 && (
                  <div className="flex items-center gap-1 mt-1">
                    <Globe className="w-3 h-3 text-gray-400" />
                    <span className="text-xs text-gray-400">
                      {doc.languages.join(", ")}
                    </span>
                  </div>
                )}
                {doc.bio && (
                  <p className="text-xs text-gray-500 mt-2 line-clamp-2">{doc.bio}</p>
                )}
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                className="bg-teal-600 hover:bg-teal-700 text-white text-xs flex-1"
                onClick={() => {
                  setSelectedDoctor(doc);
                  setBookingStep(1);
                }}
              >
                <Calendar className="w-3 h-3 mr-1" /> Book Appointment
              </Button>
            </div>
          </motion.div>
        ))}
      </div>

      {doctors.length === 0 && (
        <div className="text-center py-12">
          <Search className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400">No doctors found matching your criteria</p>
        </div>
      )}

      {/* Booking modal */}
      <AnimatePresence>
        {selectedDoctor && bookingStep > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setBookingStep(0); setSelectedDoctor(null); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-900">
                    {bookingStep === 1 ? "Select Date & Time" : "Confirm Booking"}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {selectedDoctor.name} · {selectedDoctor.specialty}
                  </p>
                </div>
                <button
                  onClick={() => { setBookingStep(0); setSelectedDoctor(null); }}
                  className="p-2 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                {bookingStep === 1 && (
                  <>
                    {/* Date selection */}
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">
                        Select Date
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {dates.map((d) => {
                          const dt = new Date(d);
                          return (
                            <button
                              key={d}
                              onClick={() => setSelectedDate(d)}
                              className={`p-2 rounded-xl text-center transition-colors ${
                                selectedDate === d
                                  ? "bg-teal-600 text-white"
                                  : "bg-gray-50 hover:bg-gray-100 text-gray-700"
                              }`}
                            >
                              <p className="text-xs">{dt.toLocaleDateString("en-US", { weekday: "short" })}</p>
                              <p className="text-lg font-bold">{dt.getDate()}</p>
                              <p className="text-xs">{dt.toLocaleDateString("en-US", { month: "short" })}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Time selection */}
                    {selectedDate && (
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">
                          Select Time
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                          {timeSlots.map((t) => (
                            <button
                              key={t}
                              onClick={() => setSelectedTime(t)}
                              className={`py-2 px-3 rounded-xl text-sm font-medium transition-colors ${
                                selectedTime === t
                                  ? "bg-teal-600 text-white"
                                  : "bg-gray-50 hover:bg-gray-100 text-gray-700"
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Type selection */}
                    {selectedTime && (
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">
                          Appointment Type
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { value: "video" as const, label: "Video Call", icon: Video },
                            { value: "chat" as const, label: "Chat", icon: MessageSquare },
                            { value: "in-person" as const, label: "In-Person", icon: MapPin },
                          ].map(({ value, label, icon: Icon }) => (
                            <button
                              key={value}
                              onClick={() => setSelectedType(value)}
                              className={`flex items-center gap-2 p-3 rounded-xl text-sm font-medium transition-colors ${
                                selectedType === value
                                  ? "bg-teal-600 text-white"
                                  : "bg-gray-50 hover:bg-gray-100 text-gray-700"
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Reason */}
                    {selectedTime && (
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">
                          Reason for Visit (optional)
                        </label>
                        <textarea
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Describe your symptoms or reason..."
                          rows={3}
                          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                        />
                      </div>
                    )}

                    {selectedDate && selectedTime && (
                      <Button
                        onClick={() => setBookingStep(2)}
                        className="w-full bg-teal-600 hover:bg-teal-700 text-white"
                      >
                        Review Booking
                      </Button>
                    )}
                  </>
                )}

                {bookingStep === 2 && (
                  <>
                    <div className="space-y-3">
                      {/* Payment notice */}
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2">
                        <DollarSign className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-700">
                          You will be taken to a secure payment page to complete your booking.
                        </p>
                      </div>

                      <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Doctor</span>
                          <span className="font-medium text-gray-900">{selectedDoctor.name}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Specialty</span>
                          <span className="font-medium text-gray-900">{selectedDoctor.specialty}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Date</span>
                          <span className="font-medium text-gray-900">{new Date(selectedDate).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Time</span>
                          <span className="font-medium text-gray-900">{selectedTime}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Type</span>
                          <span className="font-medium text-gray-900 capitalize">{selectedType.replace("-", " ")}</span>
                        </div>
                        {selectedDoctor.consultationFee && (
                          <div className="flex justify-between text-sm pt-2 border-t border-gray-200">
                            <span className="text-gray-500">Total Due</span>
                            <span className="font-bold text-gray-900">${selectedDoctor.consultationFee}</span>
                          </div>
                        )}
                      </div>

                      {reason && (
                        <div className="bg-gray-50 rounded-xl p-4">
                          <p className="text-xs text-gray-400 mb-1">Reason for visit</p>
                          <p className="text-sm text-gray-700">{reason}</p>
                        </div>
                      )}

                      {bookingError && (
                        <p className="text-xs text-red-500 bg-red-50 rounded-lg px-3 py-2">
                          {bookingError}
                        </p>
                      )}
                    </div>

                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => setBookingStep(1)}
                        disabled={isPending}
                        className="flex-1"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleBook}
                        disabled={isPending}
                        className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
                      >
                        <Check className="w-4 h-4 mr-1" />
                        {isPending ? "Redirecting to payment..." : "Book & Pay"}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
