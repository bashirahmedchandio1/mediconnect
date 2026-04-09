"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Video, Clock, Shield, FileText, Users, Heart } from "lucide-react";

const features = [
  {
    icon: Video,
    title: "HD Video Consultations",
    description:
      "Connect face-to-face with doctors through crystal-clear video calls from any device, anywhere.",
    colorClass: "bg-teal-50 text-teal-600",
  },
  {
    icon: Clock,
    title: "24/7 Availability",
    description:
      "Access healthcare round-the-clock. Board-certified doctors are always online, even at midnight.",
    colorClass: "bg-blue-50 text-blue-600",
  },
  {
    icon: Shield,
    title: "HIPAA Compliant",
    description:
      "Your health data is end-to-end encrypted and protected with enterprise-grade security.",
    colorClass: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: FileText,
    title: "Digital Prescriptions",
    description:
      "Receive e-prescriptions instantly, sent directly to your preferred pharmacy — no paper needed.",
    colorClass: "bg-teal-50 text-teal-600",
  },
  {
    icon: Users,
    title: "Specialist Network",
    description:
      "Access 500+ board-certified specialists across 30+ medical specialties with one subscription.",
    colorClass: "bg-blue-50 text-blue-600",
  },
  {
    icon: Heart,
    title: "Health Monitoring",
    description:
      "Track vitals, medications, and health metrics with smart dashboards and AI-powered insights.",
    colorClass: "bg-rose-50 text-rose-600",
  },
];

export default function Features() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="features" ref={ref} className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-widest">
            Features
          </span>
          <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-4">
            Everything you need for modern healthcare
          </h2>
          <p className="text-gray-500 text-lg">
            A complete telemedicine platform designed to make quality healthcare
            accessible to everyone.
          </p>
        </motion.div>

        {/* Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group p-6 rounded-2xl border border-gray-100 hover:border-teal-200 hover:shadow-lg hover:shadow-teal-50 transition-all duration-300"
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${feature.colorClass} group-hover:scale-110 transition-transform duration-200`}
              >
                <feature.icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {feature.title}
              </h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
