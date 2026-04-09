"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Brain, HeartPulse, Baby, Leaf, Moon, Activity } from "lucide-react";

const programs = [
  {
    title: "Mental Health",
    description:
      "Talk to licensed providers for stress, anxiety, burnout, and follow-up care without waiting weeks.",
    icon: Brain,
    accent: "from-sky-500/15 to-cyan-500/5",
  },
  {
    title: "Chronic Care",
    description:
      "Stay on top of diabetes, blood pressure, and long-term treatment plans with ongoing check-ins.",
    icon: HeartPulse,
    accent: "from-rose-500/15 to-orange-500/5",
  },
  {
    title: "Family Health",
    description:
      "Manage parents, children, and household records in one place with shared reminders and prescriptions.",
    icon: Baby,
    accent: "from-teal-500/15 to-emerald-500/5",
  },
  {
    title: "Preventive Wellness",
    description:
      "Build healthier routines with screening reminders, nutrition guidance, and personalized health goals.",
    icon: Leaf,
    accent: "from-lime-500/15 to-green-500/5",
  },
  {
    title: "Sleep and Recovery",
    description:
      "Get guidance for fatigue, sleep quality, recovery plans, and sustainable lifestyle changes.",
    icon: Moon,
    accent: "from-indigo-500/15 to-violet-500/5",
  },
  {
    title: "Urgent Advice",
    description:
      "Handle everyday issues fast, from fevers and infections to prescription questions and care triage.",
    icon: Activity,
    accent: "from-amber-500/15 to-yellow-500/5",
  },
];

export default function CarePrograms() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="care-programs" ref={ref} className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mb-14"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-[0.3em]">
            Care Programs
          </span>
          <div className="mt-4 grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
            <h2 className="text-4xl font-bold text-gray-900 leading-tight">
              More than quick appointments. Built for the full rhythm of care.
            </h2>
            <p className="text-gray-500 text-lg leading-relaxed">
              Patients use MediConnect for urgent questions, ongoing treatment,
              and everyday health routines that need consistency.
            </p>
          </div>
        </motion.div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {programs.map((program, index) => {
            const Icon = program.icon;

            return (
              <motion.article
                key={program.title}
                initial={{ opacity: 0, y: 28 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.45, delay: index * 0.08 }}
                className="group relative overflow-hidden rounded-[2rem] border border-gray-100 bg-gray-50 p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-100/50"
              >
                <div
                  className={`absolute inset-x-0 top-0 h-28 bg-gradient-to-br ${program.accent} opacity-90`}
                />
                <div className="relative">
                  <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-teal-600 shadow-sm ring-1 ring-gray-100">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-semibold text-gray-900 mb-3">
                    {program.title}
                  </h3>
                  <p className="text-sm leading-7 text-gray-600">
                    {program.description}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
