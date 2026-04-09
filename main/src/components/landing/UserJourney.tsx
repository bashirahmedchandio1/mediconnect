"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Search, Clock, MonitorPlay, FileCheck } from "lucide-react";

const steps = [
  {
    icon: Search,
    label: "Search",
    sub: "Find a doctor by specialty",
    color: "bg-teal-500",
    ring: "ring-teal-100",
  },
  {
    icon: Clock,
    label: "Select Time",
    sub: "Pick a slot that fits you",
    color: "bg-blue-500",
    ring: "ring-blue-100",
  },
  {
    icon: MonitorPlay,
    label: "Consult",
    sub: "Talk via secure video call",
    color: "bg-indigo-500",
    ring: "ring-indigo-100",
  },
  {
    icon: FileCheck,
    label: "Get Prescription",
    sub: "Sent to your pharmacy instantly",
    color: "bg-violet-500",
    ring: "ring-violet-100",
  },
];

export default function UserJourney() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <section ref={ref} className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-widest">
            Your Journey
          </span>
          <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-3">
            From search to prescription in minutes
          </h2>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">
            A seamless, end-to-end experience — no paperwork, no phone trees, no waiting.
          </p>
        </motion.div>

        {/* Desktop: horizontal flow */}
        <div className="relative flex flex-col md:flex-row items-center justify-center gap-0">
          {steps.map((step, i) => (
            <div key={step.label} className="flex flex-col md:flex-row items-center">
              {/* Step card */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={inView ? { opacity: 1, scale: 1 } : {}}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="flex flex-col items-center text-center w-44"
              >
                {/* Icon circle */}
                <div
                  className={`w-20 h-20 rounded-full ${step.color} ring-8 ${step.ring} flex items-center justify-center mb-4 shadow-lg`}
                >
                  <step.icon className="w-9 h-9 text-white" />
                </div>

                {/* Step number pill */}
                <span className="text-xs font-bold text-gray-400 mb-1">
                  0{i + 1}
                </span>
                <h3 className="text-base font-bold text-gray-900 mb-1">{step.label}</h3>
                <p className="text-xs text-gray-500 leading-snug">{step.sub}</p>
              </motion.div>

              {/* Connector arrow between steps */}
              {i < steps.length - 1 && (
                <motion.div
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={inView ? { opacity: 1, scaleX: 1 } : {}}
                  transition={{ duration: 0.4, delay: i * 0.15 + 0.3 }}
                  className="hidden md:flex items-center mx-2 origin-left"
                >
                  <div className="w-16 h-0.5 bg-gradient-to-r from-gray-300 to-gray-300 relative">
                    <svg
                      className="absolute -right-2 -top-[7px]"
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                    >
                      <path
                        d="M6 4l4 4-4 4"
                        stroke="#9CA3AF"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </motion.div>
              )}

              {/* Mobile connector */}
              {i < steps.length - 1 && (
                <div className="md:hidden w-0.5 h-8 bg-gray-200 my-2" />
              )}
            </div>
          ))}
        </div>

        {/* Bottom note */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="text-center text-sm text-gray-400 mt-12"
        >
          Average total time from sign-up to prescription:{" "}
          <span className="font-semibold text-teal-600">under 15 minutes</span>
        </motion.p>
      </div>
    </section>
  );
}
