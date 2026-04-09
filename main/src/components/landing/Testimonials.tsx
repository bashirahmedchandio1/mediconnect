"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Star, Quote } from "lucide-react";

const testimonials = [
  {
    name: "Emily Rodriguez",
    role: "Working Mom",
    avatar: "ER",
    avatarColor: "bg-teal-500",
    rating: 5,
    text: "MediConnect saved me hours of waiting at the clinic. I got a diagnosis for my daughter in under 10 minutes from a real doctor. This is the future of healthcare!",
  },
  {
    name: "James Park",
    role: "Software Engineer",
    avatar: "JP",
    avatarColor: "bg-blue-500",
    rating: 5,
    text: "As someone with a crazy work schedule, being able to consult a doctor at 11 PM about my back pain was incredible. The doctor was thorough and sent the prescription immediately.",
  },
  {
    name: "Dr. Aisha Patel",
    role: "Physical Therapist",
    avatar: "AP",
    avatarColor: "bg-indigo-500",
    rating: 5,
    text: "Even as a healthcare professional, I use MediConnect for my family. The platform is seamless, secure, and the doctors are genuinely excellent.",
  },
  {
    name: "Marcus Thompson",
    role: "Retired Teacher",
    avatar: "MT",
    avatarColor: "bg-violet-500",
    rating: 5,
    text: "I live in a rural area with limited local doctors. MediConnect has been a lifeline. I can see specialists I never had access to before.",
  },
  {
    name: "Sophie Chen",
    role: "Freelance Designer",
    avatar: "SC",
    avatarColor: "bg-rose-500",
    rating: 5,
    text: "The pricing is incredibly fair. No insurance? No problem. I can see a doctor for less than a co-pay and from my couch. Love this service.",
  },
  {
    name: "David Kim",
    role: "Small Business Owner",
    avatar: "DK",
    avatarColor: "bg-amber-500",
    rating: 5,
    text: "Offering MediConnect to my employees has been one of the best business decisions I've made. They love it and it reduced our healthcare costs significantly.",
  },
];

export default function Testimonials() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="testimonials" ref={ref} className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-widest">
            Testimonials
          </span>
          <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-4">
            Loved by thousands of patients
          </h2>
          <p className="text-gray-500 text-lg">
            Real stories from real people who transformed how they access
            healthcare.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 30 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="bg-gray-50 rounded-2xl p-6 hover:shadow-md transition-shadow duration-200"
            >
              <Quote className="w-8 h-8 text-teal-200 mb-3" />
              <p className="text-gray-700 text-sm leading-relaxed mb-5">{t.text}</p>
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full ${t.avatarColor} flex items-center justify-center text-white text-sm font-bold shrink-0`}
                >
                  {t.avatar}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 text-sm">{t.name}</p>
                  <p className="text-gray-400 text-xs">{t.role}</p>
                </div>
                <div className="ml-auto flex gap-0.5 shrink-0">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="w-3 h-3 fill-amber-400 text-amber-400" />
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
