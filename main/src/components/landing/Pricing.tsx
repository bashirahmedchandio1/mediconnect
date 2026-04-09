"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: 0,
    period: "forever",
    description: "Perfect for occasional consultations",
    features: [
      "1 free consultation / month",
      "Basic health tracking",
      "Prescription delivery",
      "24/7 chat support",
    ],
    cta: "Get Started Free",
    highlight: false,
  },
  {
    name: "Pro",
    price: 29,
    period: "month",
    description: "For individuals who prioritize their health",
    features: [
      "Unlimited consultations",
      "Priority doctor matching",
      "Full health dashboard",
      "Specialist access",
      "Lab test ordering",
      "Family profiles (up to 3)",
    ],
    cta: "Start Pro Trial",
    highlight: true,
  },
  {
    name: "Enterprise",
    price: 99,
    period: "month",
    description: "For teams and organizations",
    features: [
      "Everything in Pro",
      "Unlimited family members",
      "Dedicated health manager",
      "API access",
      "Custom integrations",
      "Priority SLA support",
    ],
    cta: "Contact Sales",
    highlight: false,
  },
];

export default function Pricing() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="pricing" ref={ref} className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-widest">
            Pricing
          </span>
          <h2 className="text-4xl font-bold text-gray-900 mt-3 mb-4">
            Transparent, affordable pricing
          </h2>
          <p className="text-gray-500 text-lg">
            No hidden fees. No surprise bills. Pay only for what you need.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8 items-center">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.15 }}
              className={`relative flex flex-col rounded-3xl p-8 ${
                plan.highlight
                  ? "bg-teal-600 text-white shadow-2xl shadow-teal-200 scale-105"
                  : "bg-white border border-gray-100 shadow-sm"
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-amber-400 text-amber-900 text-xs font-bold px-4 py-1.5 rounded-full whitespace-nowrap">
                  Most Popular
                </div>
              )}

              {/* Price */}
              <div className="mb-6">
                <h3
                  className={`text-sm font-semibold mb-2 ${
                    plan.highlight ? "text-teal-200" : "text-gray-500"
                  }`}
                >
                  {plan.name}
                </h3>
                <div className="flex items-baseline gap-1">
                  <span
                    className={`text-5xl font-bold ${
                      plan.highlight ? "text-white" : "text-gray-900"
                    }`}
                  >
                    ${plan.price}
                  </span>
                  <span
                    className={`text-sm ${
                      plan.highlight ? "text-teal-200" : "text-gray-400"
                    }`}
                  >
                    /{plan.period}
                  </span>
                </div>
                <p
                  className={`text-sm mt-2 ${
                    plan.highlight ? "text-teal-200" : "text-gray-500"
                  }`}
                >
                  {plan.description}
                </p>
              </div>

              {/* Features */}
              <ul className="space-y-3 flex-1 mb-8">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5">
                    <Check
                      className={`w-4 h-4 shrink-0 ${
                        plan.highlight ? "text-teal-200" : "text-teal-500"
                      }`}
                    />
                    <span
                      className={`text-sm ${
                        plan.highlight ? "text-teal-100" : "text-gray-600"
                      }`}
                    >
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              <Button
                size="lg"
                className={`w-full h-12 font-semibold border-0 ${
                  plan.highlight
                    ? "bg-white text-teal-600 hover:bg-teal-50"
                    : "bg-teal-600 text-white hover:bg-teal-700"
                }`}
              >
                {plan.cta}
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
