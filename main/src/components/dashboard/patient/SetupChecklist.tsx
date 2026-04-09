"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Circle, ArrowRight } from "lucide-react";
import Link from "next/link";

interface SetupChecklistProps {
  hasAppointments: boolean;
  hasPrescriptions: boolean;
  hasHealthRecords: boolean;
}

export default function SetupChecklist({
  hasAppointments,
  hasPrescriptions,
  hasHealthRecords,
}: SetupChecklistProps) {
  const items = [
    {
      label: "Book your first appointment",
      done: hasAppointments,
      href: "/dashboard/patient/find-doctor",
    },
    {
      label: "Upload a health record",
      done: hasHealthRecords,
      href: "/dashboard/patient/health-records",
    },
    {
      label: "View your prescriptions",
      done: hasPrescriptions,
      href: "/dashboard/patient/prescriptions",
    },
  ];

  const allDone = items.every((i) => i.done);
  if (allDone) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-r from-teal-50 to-blue-50 rounded-2xl border border-teal-100 p-5"
    >
      <h3 className="font-bold text-gray-900 text-sm mb-3">Get Started</h3>
      <div className="space-y-2.5">
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="flex items-center gap-3 group"
          >
            {item.done ? (
              <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
            ) : (
              <Circle className="w-5 h-5 text-gray-300 group-hover:text-teal-400 shrink-0 transition-colors" />
            )}
            <span
              className={`text-sm ${
                item.done
                  ? "text-gray-400 line-through"
                  : "text-gray-700 group-hover:text-teal-700"
              } transition-colors`}
            >
              {item.label}
            </span>
            {!item.done && (
              <ArrowRight className="w-3 h-3 text-gray-300 group-hover:text-teal-500 ml-auto transition-colors" />
            )}
          </Link>
        ))}
      </div>
    </motion.div>
  );
}
