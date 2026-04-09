"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Search, CalendarCheck, Video } from "lucide-react";

const actions = [
  {
    icon: Search,
    title: "Find a Doctor",
    description: "Browse by specialty, language, or availability. Filter to find exactly the right fit.",
    bg: "from-teal-500 to-teal-600",
    shadow: "shadow-teal-200",
    badge: "500+ Specialists",
  },
  {
    icon: CalendarCheck,
    title: "Book Instantly",
    description: "Select a time that fits your day. Appointments confirmed in seconds — no phone calls.",
    bg: "from-blue-500 to-blue-600",
    shadow: "shadow-blue-200",
    badge: "Same-Day Available",
  },
  {
    icon: Video,
    title: "Start Consultation Now",
    description: "Skip the wait. Connect with an available doctor right now via secure HD video.",
    bg: "from-indigo-500 to-indigo-600",
    shadow: "shadow-indigo-200",
    badge: "< 2 Min Wait",
  },
];

export default function QuickActions() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <section ref={ref} className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-3 gap-6">
          {actions.map((action, i) => (
            <motion.div
              key={action.title}
              initial={{ opacity: 0, y: 30 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.12 }}
              className={`group relative rounded-2xl bg-gradient-to-br ${action.bg} p-6 cursor-pointer shadow-xl ${action.shadow} overflow-hidden`}
            >
              {/* Subtle radial glow */}
              <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl" />

              <div className="relative">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <action.icon className="w-6 h-6 text-white" />
                  </div>
                  <span className="bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full">
                    {action.badge}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{action.title}</h3>
                <p className="text-white/80 text-sm leading-relaxed">{action.description}</p>

                <div className="mt-5 flex items-center gap-1.5 text-white text-sm font-semibold group-hover:gap-3 transition-all duration-200">
                  Get started
                  <span className="text-lg leading-none">→</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
