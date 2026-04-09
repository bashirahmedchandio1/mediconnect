"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Zap, CalendarClock, BarChart3, BellOff, Clock, LayoutDashboard } from "lucide-react";

const patientBenefits = [
  {
    icon: Zap,
    title: "Fast access to care",
    description: "Connect with a doctor in under 2 minutes. No commute, no waiting room.",
  },
  {
    icon: CalendarClock,
    title: "Flexible scheduling",
    description: "Book at 6 AM or 11 PM. Choose times that work around your life, not ours.",
  },
  {
    icon: BellOff,
    title: "No waiting room stress",
    description: "Your appointment is on your terms — from your couch, office, or anywhere.",
  },
];

const doctorBenefits = [
  {
    icon: LayoutDashboard,
    title: "Manage availability easily",
    description: "Set your hours, block time off, and update your schedule in seconds.",
  },
  {
    icon: CalendarClock,
    title: "Sync schedule automatically",
    description: "Your calendar stays up to date without manual effort — always accurate.",
  },
  {
    icon: BarChart3,
    title: "Reduce no-shows",
    description: "Smart reminders and easy rescheduling cut no-shows by up to 70%.",
  },
];

export default function ForPatientsAndDoctors() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section ref={ref} className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-widest">
            Built for Everyone
          </span>
          <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-4">
            Whether you heal or get healed
          </h2>
          <p className="text-gray-500 text-lg">
            MediConnect works beautifully for both patients seeking care and
            doctors delivering it.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Patients panel */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm"
          >
            {/* Label */}
            <div className="inline-flex items-center gap-2 bg-teal-50 text-teal-700 px-3 py-1.5 rounded-full text-sm font-semibold mb-6">
              <span className="text-lg">🧑‍💻</span>
              For Patients
            </div>

            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              Healthcare that fits your life
            </h3>
            <p className="text-gray-500 text-sm mb-8 leading-relaxed">
              Fast access, flexible scheduling, and care delivered entirely on
              your terms.
            </p>

            <div className="space-y-6">
              {patientBenefits.map((b, i) => (
                <motion.div
                  key={b.title}
                  initial={{ opacity: 0, y: 16 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.4, delay: 0.3 + i * 0.1 }}
                  className="flex gap-4"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                    <b.icon className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{b.title}</p>
                    <p className="text-gray-500 text-sm mt-0.5 leading-relaxed">
                      {b.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-gray-100 flex flex-wrap gap-3">
              {["No insurance needed", "Cancel anytime", "Free first visit"].map((tag) => (
                <span
                  key={tag}
                  className="text-xs font-medium text-teal-700 bg-teal-50 border border-teal-100 px-3 py-1.5 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Doctors panel */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="bg-gradient-to-br from-teal-600 to-teal-700 rounded-3xl p-8 shadow-xl shadow-teal-100"
          >
            {/* Label */}
            <div className="inline-flex items-center gap-2 bg-white/20 text-white px-3 py-1.5 rounded-full text-sm font-semibold mb-6">
              <span className="text-lg">👨‍⚕️</span>
              For Doctors
            </div>

            <h3 className="text-2xl font-bold text-white mb-2">
              Practice medicine without the paperwork
            </h3>
            <p className="text-teal-100 text-sm mb-8 leading-relaxed">
              Smart scheduling tools that handle the logistics so you can focus
              on what matters — your patients.
            </p>

            <div className="space-y-6">
              {doctorBenefits.map((b, i) => (
                <motion.div
                  key={b.title}
                  initial={{ opacity: 0, y: 16 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.4, delay: 0.4 + i * 0.1 }}
                  className="flex gap-4"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <b.icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-white text-sm">{b.title}</p>
                    <p className="text-teal-100 text-sm mt-0.5 leading-relaxed">
                      {b.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-white/20 flex flex-wrap gap-3">
              {["Free to join", "Set your own rates", "Full schedule control"].map((tag) => (
                <span
                  key={tag}
                  className="text-xs font-medium text-white bg-white/15 border border-white/20 px-3 py-1.5 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
