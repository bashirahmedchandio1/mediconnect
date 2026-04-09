"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, BadgeCheck, Star, Clock } from "lucide-react";

const trustSignals = [
  { icon: BadgeCheck, label: "Verified doctors" },
  { icon: Star,       label: "4.9 / 5 rating" },
  { icon: Clock,      label: "< 2 min wait" },
];

export default function FinalCTA() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <section ref={ref} className="py-24 bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
        >
          {/* Eyebrow */}
          <span className="inline-block text-sm font-semibold text-teal-600 uppercase tracking-widest mb-6">
            Get started today
          </span>

          {/* Headline */}
          <h2 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-5 leading-tight">
            Start your first consultation
            <br />
            <span className="text-teal-600">today — it's free</span>
          </h2>

          <p className="text-gray-500 text-lg mb-10 max-w-xl mx-auto leading-relaxed">
            No credit card. No waiting. Just honest, accessible healthcare from
            doctors who actually care — whenever you need it.
          </p>

          {/* CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-4 justify-center mb-10"
          >
            <Button
              size="lg"
              className="bg-teal-600 hover:bg-teal-700 text-white border-0 h-13 px-8 text-base font-semibold gap-2 shadow-lg shadow-teal-200"
            >
              Start Free Consultation
              <ArrowRight className="w-5 h-5" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-13 px-8 text-base font-semibold border-gray-200 text-gray-700 hover:border-teal-300 hover:text-teal-700"
            >
              Browse Doctors First
            </Button>
          </motion.div>

          {/* Trust signals */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex flex-wrap items-center justify-center gap-6"
          >
            {trustSignals.map((s) => (
              <div key={s.label} className="flex items-center gap-2 text-sm text-gray-500">
                <s.icon className="w-4 h-4 text-teal-500" />
                {s.label}
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
