"use client";

import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "Can I choose between video, audio, and chat consultations?",
    answer:
      "Yes. Patients can start with chat, switch to audio when faster, or use video when the doctor needs a closer look.",
  },
  {
    question: "Do doctors issue prescriptions and follow-up instructions?",
    answer:
      "They can share prescriptions, care notes, and next-step guidance immediately after a consultation when clinically appropriate.",
  },
  {
    question: "Is MediConnect useful for families and dependents?",
    answer:
      "Yes. Family profiles let one household coordinate appointments, reminders, and records without juggling separate workflows.",
  },
  {
    question: "How quickly can I usually talk to a doctor?",
    answer:
      "Typical response times are measured in minutes for general care, while scheduled specialist visits can be booked ahead around your availability.",
  },
];

export default function FAQ() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" ref={ref} className="py-24 bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <span className="text-sm font-semibold text-teal-600 uppercase tracking-[0.3em]">
            FAQ
          </span>
          <h2 className="mt-4 text-4xl font-bold text-gray-900">
            Questions people ask before they switch to digital care
          </h2>
          <p className="mt-4 text-lg text-gray-500 leading-relaxed">
            The basics, clearly answered so new patients can move without
            hesitation.
          </p>
        </motion.div>

        <div className="space-y-4">
          {faqs.map((faq, index) => {
            const open = openIndex === index;

            return (
              <motion.div
                key={faq.question}
                initial={{ opacity: 0, y: 24 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.45, delay: index * 0.08 }}
                className="rounded-[1.75rem] border border-gray-200 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(open ? -1 : index)}
                  className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left"
                  aria-expanded={open}
                >
                  <span className="text-lg font-semibold text-gray-900">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-teal-600 transition-transform ${
                      open ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <div
                  className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                    open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="px-6 pb-6 text-sm leading-7 text-gray-600">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
