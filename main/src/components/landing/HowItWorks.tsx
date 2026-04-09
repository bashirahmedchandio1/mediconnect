"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Search, Calendar, Video, CheckCircle } from "lucide-react";

const steps = [
  {
    icon: Search,
    step: "01",
    title: "Find Your Doctor",
    description:
      "Search from 500+ board-certified doctors by specialty, availability, and patient ratings.",
  },
  {
    icon: Calendar,
    step: "02",
    title: "Book an Appointment",
    description:
      "Choose a time that works for you — today, tonight, or whenever is most convenient.",
  },
  {
    icon: Video,
    step: "03",
    title: "Attend Your Consultation",
    description:
      "Join your video call from anywhere in the world. Your doctor is ready and waiting.",
  },
  {
    icon: CheckCircle,
    step: "04",
    title: "Get Your Care Plan",
    description:
      "Receive prescriptions, referrals, or personalized follow-up plans right to your app.",
  },
];

export default function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="how-it-works" ref={ref} className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-widest">
            How It Works
          </span>
          <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-4">
            Healthcare in 4 simple steps
          </h2>
          <p className="text-gray-500 text-lg">
            Getting care has never been easier. Start your consultation in under
            2 minutes.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {/* Connector line (desktop only) */}
          <div className="hidden lg:block absolute top-12 left-[12.5%] right-[12.5%] h-0.5 bg-gradient-to-r from-teal-200 via-teal-400 to-teal-200" />

          {steps.map((step, i) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.15 }}
              className="relative flex flex-col items-center text-center"
            >
              <div className="w-24 h-24 bg-white rounded-2xl shadow-md border border-teal-100 flex items-center justify-center mb-4 relative z-10">
                <step.icon className="w-10 h-10 text-teal-600" />
              </div>
              <span className="text-xs font-bold text-teal-500 mb-2 tracking-widest">
                STEP {step.step}
              </span>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {step.title}
              </h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
