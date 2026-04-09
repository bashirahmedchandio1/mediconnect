"use client";

import { motion } from "framer-motion";
import { CheckCircle, AlertCircle, ArrowRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";

interface Prescription {
  id: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  status: string;
  refillsAllowed: number | null;
  refillsUsed: number | null;
  issuedAt: Date;
  expiresAt: Date | null;
  doctorName: string | null;
}

interface RecentPrescriptionsProps {
  prescriptions: Prescription[];
}

export default function RecentPrescriptions({ prescriptions }: RecentPrescriptionsProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h3 className="font-bold text-gray-900">Recent Prescriptions</h3>
        <Link href="/dashboard/patient/prescriptions">
          <Button variant="ghost" size="sm" className="text-teal-600 text-xs gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Button>
        </Link>
      </div>
      <div className="divide-y divide-gray-50">
        {prescriptions.map((rx) => {
          const refillsLeft = (rx.refillsAllowed ?? 0) - (rx.refillsUsed ?? 0);
          return (
            <div key={rx.id} className="px-5 py-3.5 flex items-center gap-3">
              {rx.status === "active" ? (
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
              ) : rx.status === "refill_requested" ? (
                <RefreshCw className="w-4 h-4 text-amber-500 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-gray-300 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {rx.medicationName} {rx.dosage}
                </p>
                <p className="text-xs text-gray-400">
                  Issued {formatDistanceToNow(new Date(rx.issuedAt), { addSuffix: true })}
                  {refillsLeft > 0 && ` · ${refillsLeft} refill${refillsLeft !== 1 ? "s" : ""} left`}
                </p>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  rx.status === "active"
                    ? "bg-green-50 text-green-700"
                    : rx.status === "refill_requested"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {rx.status === "refill_requested" ? "refill pending" : rx.status}
              </span>
            </div>
          );
        })}
      </div>
      {prescriptions.length === 0 && (
        <p className="text-center text-sm text-gray-400 py-8">No prescriptions yet</p>
      )}
    </div>
  );
}
