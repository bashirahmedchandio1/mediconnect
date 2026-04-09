"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { DoorOpen, Home, CalendarHeart, Sparkles } from "lucide-react";

const benefits = [
  {
    icon: DoorOpen,
    headline: "No waiting rooms",
    sub: "Skip the uncomfortable chairs and hour-long waits. Your couch is now the waiting room — and you never wait.",
    accent: "teal",
    bg: "bg-teal-50",
    iconBg: "bg-teal-100",
    iconColor: "text-teal-600",
    border: "border-teal-100",
  },
  {
    icon: Home,
    headline: "Consult from home",
    sub: "See a doctor in your pajamas if you want to. Healthcare shouldn't require you to leave when you're already unwell.",
    accent: "blue",
    bg: "bg-blue-50",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
    border: "border-blue-100",
  },
  {
    icon: CalendarHeart,
    headline: "Appointments that fit your schedule",
    sub: "Morning person? Night owl? Working parent? Book a slot that actually works for you — not just what's left over.",
    accent: "indigo",
    bg: "bg-indigo-50",
    iconBg: "bg-indigo-100",
    iconColor: "text-indigo-600",
    border: "border-indigo-100",
  },
  {
    icon: Sparkles,
    headline: "Stay organized without effort",
    sub: "Your prescriptions, records, and follow-up plans all live in one place. No folders, no lost paperwork, no confusion.",
    accent: "violet",
    bg: "bg-violet-50",
    iconBg: "bg-violet-100",
    iconColor: "text-violet-600",
    border: "border-violet-100",
  },
];

export default function RealBenefits() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section ref={ref} className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="max-w-2xl mb-16"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-widest">
            Real Benefits
          </span>
          <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-4 leading-tight">
            Not features —
            <br />
            <span className="text-teal-600">real changes to your day</span>
          </h2>
          <p className="text-gray-500 text-lg leading-relaxed">
            We don't just list what MediConnect does. Here's how it actually makes
            your life easier, every single day.
          </p>
        </motion.div>

        {/* Benefit cards */}
        <div className="grid md:grid-cols-2 gap-6">
          {benefits.map((b, i) => (
            <motion.div
              key={b.headline}
              initial={{ opacity: 0, y: 30 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.12 }}
              className={`${b.bg} border ${b.border} rounded-2xl p-7 group hover:shadow-md transition-shadow duration-200`}
            >
              <div className={`w-12 h-12 ${b.iconBg} rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-200`}>
                <b.icon className={`w-6 h-6 ${b.iconColor}`} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3 leading-snug">
                "{b.headline}"
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed">{b.sub}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
