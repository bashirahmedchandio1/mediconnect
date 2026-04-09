"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { BellRing, FileText, MapPin, ShieldCheck } from "lucide-react";

const features = [
  {
    title: "Live reminders",
    description: "Get nudges before medication windows, follow-ups, and lab deadlines.",
    icon: BellRing,
  },
  {
    title: "Visit summaries",
    description: "Every consult ends with clear next steps, notes, and prescription history.",
    icon: FileText,
  },
  {
    title: "Nearby pharmacy routing",
    description: "Send scripts where it is easiest to pick them up right after the call.",
    icon: MapPin,
  },
  {
    title: "Private by default",
    description: "Sessions, records, and messaging stay behind secure, patient-safe controls.",
    icon: ShieldCheck,
  },
];

export default function MobileExperience() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section ref={ref} className="py-24 bg-gradient-to-b from-slate-950 via-slate-900 to-teal-950 text-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr]">
          <motion.div
            initial={{ opacity: 0, x: -32 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="relative mx-auto w-full max-w-md"
          >
            <div className="absolute inset-0 -z-10 bg-teal-400/20 blur-3xl" />
            <div className="relative mx-auto w-[280px] rounded-[2.8rem] border border-white/10 bg-slate-950 p-3 shadow-2xl shadow-black/40">
              <div className="rounded-[2.2rem] border border-white/10 bg-gradient-to-b from-slate-900 to-slate-800 p-5">
                <div className="mb-5 flex items-center justify-between text-xs text-slate-300">
                  <span>Care Companion</span>
                  <span>9:41</span>
                </div>

                <div className="rounded-[1.6rem] bg-white/5 p-4 backdrop-blur">
                  <p className="text-xs uppercase tracking-[0.25em] text-teal-200">
                    Today
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold">
                    You are fully on track.
                  </h3>
                  <div className="mt-5 rounded-2xl bg-teal-400/10 p-4 ring-1 ring-teal-300/20">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-300">Next consult</p>
                        <p className="mt-1 text-lg font-medium">Dermatology at 2:30 PM</p>
                      </div>
                      <div className="h-11 w-11 rounded-2xl bg-teal-300 text-slate-950 flex items-center justify-center text-sm font-bold">
                        DR
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3">
                    <div className="rounded-2xl bg-white p-4 text-slate-900">
                      <p className="text-sm font-medium">Prescription synced</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Pickup available 12 minutes away.
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-sm font-medium">Recovery check-in</p>
                      <p className="mt-1 text-xs text-slate-300">
                        Sleep quality is up 18% this week.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 32 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <span className="text-sm font-semibold uppercase tracking-[0.3em] text-teal-200">
              Mobile Experience
            </span>
            <h2 className="mt-4 text-4xl font-bold leading-tight">
              A home screen that keeps care moving after the appointment ends.
            </h2>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
              The platform is not just for booking. It helps patients remember,
              recover, follow through, and stay connected between visits.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {features.map((feature, index) => {
                const Icon = feature.icon;

                return (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 24 }}
                    animate={inView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.45, delay: 0.15 + index * 0.08 }}
                    className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
                  >
                    <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-teal-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-semibold">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-slate-300">
                      {feature.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
