"use client";

import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Bell, RefreshCw, ChevronLeft, ChevronRight, Check } from "lucide-react";

const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// April 2025 — starts on Tuesday (index 1)
const OFFSET = 1;
const TOTAL_DAYS = 30;

// Indices of available days (1-based)
const AVAILABLE = new Set([2, 4, 7, 9, 11, 14, 16, 18, 21, 23, 25, 28, 30]);

const TIME_SLOTS: Record<number, string[]> = {
  2:  ["9:00 AM", "11:00 AM", "3:00 PM"],
  4:  ["10:00 AM", "2:30 PM", "4:30 PM"],
  7:  ["8:30 AM", "12:00 PM", "5:00 PM"],
  9:  ["9:30 AM", "1:00 PM", "3:30 PM"],
  11: ["11:00 AM", "2:00 PM"],
  14: ["9:00 AM", "10:30 AM", "2:00 PM", "4:00 PM"],
  16: ["8:00 AM", "10:00 AM", "1:30 PM", "3:00 PM", "5:00 PM"],
  18: ["9:00 AM", "12:30 PM", "3:30 PM"],
  21: ["10:00 AM", "2:00 PM", "4:30 PM"],
  23: ["9:30 AM", "11:30 AM", "3:00 PM"],
  25: ["8:30 AM", "1:00 PM"],
  28: ["10:30 AM", "2:30 PM", "4:00 PM"],
  30: ["9:00 AM", "11:00 AM", "3:30 PM"],
};

const features = [
  { icon: RefreshCw, text: "Real-time doctor availability" },
  { icon: Check,    text: "Easy slot selection" },
  { icon: Bell,     text: "Automatic reminders" },
  { icon: RefreshCw, text: "Sync with your calendar" },
];

export default function SmartScheduling() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  const [selectedDay, setSelectedDay] = useState<number>(16);
  const [selectedSlot, setSelectedSlot] = useState<string | null>("1:30 PM");
  const [reminderOn, setReminderOn] = useState(true);

  // Build calendar grid cells (null = empty offset)
  const cells: (number | null)[] = [
    ...Array(OFFSET).fill(null),
    ...Array.from({ length: TOTAL_DAYS }, (_, i) => i + 1),
  ];
  // Pad to full weeks
  while (cells.length % 7 !== 0) cells.push(null);

  const currentSlots = TIME_SLOTS[selectedDay] ?? [];

  return (
    <section ref={ref} className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-widest">
            Smart Scheduling
          </span>
          <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-4">
            Choose a time that fits your day
          </h2>
          <p className="text-gray-500 text-lg">
            Never miss an appointment with smart reminders. Real-time availability,
            instant confirmation, zero phone calls.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Left: Calendar UI */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden"
          >
            {/* Calendar header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors">
                <ChevronLeft className="w-4 h-4 text-gray-500" />
              </button>
              <div className="text-center">
                <p className="font-bold text-gray-900">April 2025</p>
                <p className="text-xs text-teal-600 font-medium mt-0.5">
                  {AVAILABLE.size} slots available
                </p>
              </div>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors">
                <ChevronRight className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            {/* Day-of-week headers */}
            <div className="grid grid-cols-7 px-4 pt-3 pb-1">
              {DAYS_OF_WEEK.map((d) => (
                <div key={d} className="text-center text-xs font-semibold text-gray-400 py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 px-4 pb-4 gap-y-1">
              {cells.map((day, idx) => {
                if (day === null)
                  return <div key={`empty-${idx}`} className="h-9" />;

                const isAvailable = AVAILABLE.has(day);
                const isSelected = day === selectedDay;
                const isWeekend = (OFFSET + day - 1) % 7 >= 5; // Sat/Sun

                return (
                  <button
                    key={day}
                    onClick={() => {
                      if (!isAvailable) return;
                      setSelectedDay(day);
                      setSelectedSlot(null);
                    }}
                    disabled={!isAvailable}
                    className={`relative h-9 w-9 mx-auto rounded-full text-sm font-medium transition-all duration-150 flex flex-col items-center justify-center
                      ${isSelected
                        ? "bg-teal-600 text-white shadow-md"
                        : isAvailable
                          ? "text-gray-800 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                          : "text-gray-300 cursor-default"
                      }`}
                  >
                    {day}
                    {isAvailable && !isSelected && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-teal-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Time slots */}
            <div className="border-t border-gray-100 px-6 py-5">
              <p className="text-sm font-semibold text-gray-700 mb-3">
                Available times — April {selectedDay}
              </p>
              <div className="flex flex-wrap gap-2">
                {currentSlots.length > 0 ? (
                  currentSlots.map((slot) => (
                    <button
                      key={slot}
                      onClick={() => setSelectedSlot(slot)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 border
                        ${selectedSlot === slot
                          ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                          : "bg-white text-gray-700 border-gray-200 hover:border-teal-300 hover:text-teal-700"
                        }`}
                    >
                      {slot}
                    </button>
                  ))
                ) : (
                  <p className="text-sm text-gray-400">Select an available date above</p>
                )}
              </div>

              {selectedSlot && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 flex items-center gap-3 bg-teal-50 rounded-xl px-4 py-3"
                >
                  <div className="w-2 h-2 rounded-full bg-teal-500 shrink-0" />
                  <p className="text-sm text-teal-800 font-medium flex-1">
                    Appointment on{" "}
                    <span className="font-bold">April {selectedDay}</span> at{" "}
                    <span className="font-bold">{selectedSlot}</span>
                  </p>
                  <button className="text-xs bg-teal-600 text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
                    Confirm
                  </button>
                </motion.div>
              )}
            </div>

            {/* Reminder toggle + sync */}
            <div className="border-t border-gray-100 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">Smart reminders</span>
              </div>
              <button
                onClick={() => setReminderOn((v) => !v)}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
                  reminderOn ? "bg-teal-500" : "bg-gray-200"
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                    reminderOn ? "translate-x-5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          </motion.div>

          {/* Right: features + doctor card */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="flex flex-col gap-6"
          >
            {/* Doctor preview card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
              <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center text-2xl shrink-0">
                👩‍⚕️
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-900">Dr. Lisa Martinez</p>
                <p className="text-sm text-gray-500">Cardiologist • 12 yrs experience</p>
                <div className="flex items-center gap-1 mt-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <span key={s} className="text-amber-400 text-xs">★</span>
                  ))}
                  <span className="text-xs text-gray-400 ml-1">(347 reviews)</span>
                </div>
              </div>
              <span className="shrink-0 bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                Available
              </span>
            </div>

            {/* Scheduling feature list */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-5 text-lg">
                Scheduling that works around you
              </h3>
              <div className="space-y-4">
                {[
                  {
                    title: "Real-time availability",
                    desc: "See exactly when doctors are free — updated live as bookings come in.",
                  },
                  {
                    title: "Easy slot selection",
                    desc: "Pick a time in one tap. No back-and-forth, no phone calls.",
                  },
                  {
                    title: "Automatic reminders",
                    desc: "Get notified 24h and 1h before. Never miss an appointment again.",
                  },
                  {
                    title: "Sync with your calendar",
                    desc: "Your appointments appear in your preferred calendar automatically.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex gap-3">
                    <div className="w-5 h-5 rounded-full bg-teal-100 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sync banner */}
            <div className="bg-gradient-to-r from-teal-50 to-blue-50 border border-teal-100 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center shrink-0">
                <RefreshCw className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Smart scheduling sync</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Appointments appear in your calendar automatically — no manual entry needed.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
