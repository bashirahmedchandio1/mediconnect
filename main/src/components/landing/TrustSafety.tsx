"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { BadgeCheck, Lock, ShieldCheck, FileText } from "lucide-react";

const pillars = [
  {
    icon: BadgeCheck,
    title: "Verified Doctors",
    description:
      "Every physician is board-certified and credentialed. We verify licenses, malpractice history, and peer reviews before anyone joins.",
    tag: "100% Credentialed",
    iconBg: "bg-teal-50",
    iconColor: "text-teal-600",
    tagBg: "bg-teal-50 text-teal-700",
  },
  {
    icon: Lock,
    title: "Secure Video Consultations",
    description:
      "All video calls are end-to-end encrypted. No recordings stored without consent. Your consultation is yours alone.",
    tag: "256-bit Encrypted",
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
    tagBg: "bg-blue-50 text-blue-700",
  },
  {
    icon: ShieldCheck,
    title: "Private Patient Data",
    description:
      "Your health records are stored securely and never sold. You own your data and control exactly who can see it.",
    tag: "HIPAA Compliant",
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
    tagBg: "bg-indigo-50 text-indigo-700",
  },
  {
    icon: FileText,
    title: "Transparent Care Records",
    description:
      "Every consultation generates a clear, downloadable record. Share it with specialists or your primary doctor anytime.",
    tag: "Full Audit Trail",
    iconBg: "bg-violet-50",
    iconColor: "text-violet-600",
    tagBg: "bg-violet-50 text-violet-700",
  },
];

export default function TrustSafety() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section ref={ref} className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left: text */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6 }}
          >
            <span className="text-sm font-semibold text-teal-600 uppercase tracking-widest">
              Trust & Safety
            </span>
            <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-5 leading-tight">
              Your privacy and safety are
              <br />
              <span className="text-teal-600">never negotiable</span>
            </h2>
            <p className="text-gray-500 text-lg leading-relaxed mb-8">
              Healthcare is deeply personal. We built every layer of MediConnect
              with the highest standards of privacy, security, and medical integrity
              so you can focus on getting better — not worrying about your data.
            </p>

            {/* Trust badges row */}
            <div className="flex flex-wrap gap-3">
              {["HIPAA Certified", "SOC 2 Type II", "ISO 27001", "256-bit TLS"].map((badge) => (
                <span
                  key={badge}
                  className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-gray-100 px-3 py-1.5 rounded-full"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500 inline-block" />
                  {badge}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Right: pillar cards */}
          <div className="grid sm:grid-cols-2 gap-4">
            {pillars.map((p, i) => (
              <motion.div
                key={p.title}
                initial={{ opacity: 0, y: 30 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.2 + i * 0.1 }}
                className="bg-gray-50 rounded-2xl p-5 hover:shadow-md transition-shadow duration-200"
              >
                <div className={`w-10 h-10 rounded-xl ${p.iconBg} flex items-center justify-center mb-3`}>
                  <p.icon className={`w-5 h-5 ${p.iconColor}`} />
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${p.tagBg}`}>
                  {p.tag}
                </span>
                <h3 className="text-sm font-bold text-gray-900 mt-3 mb-1.5">{p.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{p.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
