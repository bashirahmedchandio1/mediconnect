"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play, Star } from "lucide-react";

const avatarColors = [
  "bg-teal-400",
  "bg-teal-500",
  "bg-blue-400",
  "bg-indigo-400",
  "bg-violet-400",
];

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden bg-gradient-to-br from-teal-50 via-white to-blue-50">
      {/* Subtle grid */}
      <div
        className="absolute inset-0 opacity-50"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 10h40M10 0v40M0 20h40M20 0v40M0 30h40M30 0v40' fill='none' stroke='%23e2e8f0' stroke-width='1'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Glow blobs */}
      <div className="absolute top-20 right-0 w-96 h-96 bg-teal-200 rounded-full blur-3xl opacity-30 -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-200 rounded-full blur-3xl opacity-30 translate-y-1/2 -translate-x-1/4 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 grid lg:grid-cols-2 gap-12 items-center">
        {/* Left content */}
        <div>
          {/* Badge */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="inline-flex items-center gap-2 bg-teal-50 border border-teal-200 text-teal-700 rounded-full px-4 py-1.5 text-sm font-medium mb-6"
          >
            <Star className="w-3.5 h-3.5 fill-teal-500 text-teal-500" />
            Trusted by 50,000+ patients worldwide
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="text-5xl sm:text-6xl font-bold text-gray-900 leading-tight mb-6"
          >
            Healthcare at Your{" "}
            <span className="text-teal-600 relative inline-block">
              Fingertips
              <svg
                className="absolute -bottom-2 left-0 w-full"
                viewBox="0 0 300 12"
                fill="none"
                aria-hidden
              >
                <path
                  d="M2 10C50 3 100 0 150 5C200 10 250 7 298 3"
                  stroke="#0D9488"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </motion.h1>

          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.35 }}
            className="text-lg text-gray-600 mb-8 max-w-lg leading-relaxed"
          >
            Connect with board-certified doctors instantly. Get diagnoses,
            prescriptions, and personalized care plans — all from the comfort of
            home.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex flex-wrap gap-4 mb-12"
          >
            <Button
              size="lg"
              className="bg-teal-600 hover:bg-teal-700 text-white border-0 gap-2 h-12 px-6"
            >
              Start Free Consultation
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="lg" className="gap-2 h-12 px-6 border-gray-200">
              <Play className="w-4 h-4 fill-teal-600 text-teal-600" />
              Watch Demo
            </Button>
          </motion.div>

          {/* Social proof */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.65 }}
            className="flex items-center gap-4"
          >
            <div className="flex -space-x-2">
              {avatarColors.map((color, i) => (
                <div
                  key={i}
                  className={`w-8 h-8 rounded-full border-2 border-white ${color} flex items-center justify-center text-white text-xs font-bold`}
                >
                  {String.fromCharCode(65 + i)}
                </div>
              ))}
            </div>
            <div>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                4.9/5 from 12,000+ reviews
              </p>
            </div>
          </motion.div>
        </div>

        {/* Right: UI mockup */}
        <motion.div
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="relative hidden lg:block"
        >
          {/* Doctor card */}
          <div className="relative bg-white rounded-3xl shadow-2xl p-6 border border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center text-xl">
                👨‍⚕️
              </div>
              <div>
                <p className="font-semibold text-gray-900">Dr. Sarah Johnson</p>
                <p className="text-sm text-gray-500">General Practitioner • 4.9 ★</p>
              </div>
              <span className="ml-auto bg-green-100 text-green-700 text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap">
                Available Now
              </span>
            </div>
            <div className="bg-teal-50 rounded-xl p-4 mb-4">
              <p className="text-sm text-teal-800 font-medium mb-1">Next appointment</p>
              <p className="text-2xl font-bold text-teal-700">Today, 2:30 PM</p>
              <p className="text-xs text-teal-600 mt-1">Video consultation • 30 min</p>
            </div>
            <div className="flex gap-2">
              <button className="flex-1 bg-teal-600 text-white text-sm font-medium py-2.5 rounded-xl hover:bg-teal-700 transition-colors">
                Join Call
              </button>
              <button className="flex-1 border border-gray-200 text-gray-700 text-sm font-medium py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                Reschedule
              </button>
            </div>
          </div>

          {/* Floating card — prescriptions */}
          <motion.div
            animate={{ y: [-5, 5, -5] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute -top-6 -left-6 bg-white rounded-2xl shadow-xl p-4 border border-gray-100 w-48"
          >
            <p className="text-xs text-gray-500 mb-1">Prescriptions ready</p>
            <p className="text-2xl font-bold text-gray-900">3</p>
            <p className="text-xs text-teal-600 font-medium mt-1">↗ Sent to pharmacy</p>
          </motion.div>

          {/* Floating card — response time */}
          <motion.div
            animate={{ y: [5, -5, 5] }}
            transition={{ duration: 3.5, repeat: Infinity }}
            className="absolute -bottom-4 -right-4 bg-white rounded-2xl shadow-xl p-4 border border-gray-100 w-52"
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <p className="text-xs text-gray-600">Response time</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{"< 2 min"}</p>
            <p className="text-xs text-gray-400 mt-1">Average wait time</p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
