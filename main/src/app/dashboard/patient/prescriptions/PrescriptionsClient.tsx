"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Filter,
  X,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { requestRefill } from "../_actions";

interface Prescription {
  id: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  duration: string | null;
  instructions: string | null;
  refillsAllowed: number | null;
  refillsUsed: number | null;
  issuedAt: Date;
  expiresAt: Date | null;
  status: string;
  doctorName: string | null;
}

const statusConfig: Record<string, { color: string; icon: React.ElementType }> = {
  active: { color: "bg-green-50 text-green-700 border-green-200", icon: CheckCircle },
  expired: { color: "bg-gray-100 text-gray-500 border-gray-200", icon: AlertCircle },
  refill_requested: { color: "bg-amber-50 text-amber-700 border-amber-200", icon: RefreshCw },
};

export default function PrescriptionsClient({ prescriptions }: { prescriptions: Prescription[] }) {
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [refillError, setRefillError] = useState<string | null>(null);

  const filtered = filter === "all" ? prescriptions : prescriptions.filter((r) => r.status === filter);

  function handleRefill(id: string) {
    setRefillError(null);
    startTransition(async () => {
      try {
        await requestRefill(id);
      } catch (e) {
        setRefillError(e instanceof Error ? e.message : "Failed to request refill");
      }
    });
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-gray-400" />
        {["all", "active", "refill_requested", "expired"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === f ? "bg-teal-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {f === "refill_requested" ? "Refill Pending" : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {refillError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {refillError}
          <button onClick={() => setRefillError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((rx, i) => {
          const refillsLeft = (rx.refillsAllowed ?? 0) - (rx.refillsUsed ?? 0);
          const cfg = statusConfig[rx.status] ?? statusConfig.expired;
          const StatusIcon = cfg.icon;
          const isExpanded = expanded === rx.id;

          return (
            <motion.div
              key={rx.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
            >
              <div className="p-5 flex items-center gap-4">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-indigo-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-gray-900">{rx.medicationName} {rx.dosage}</p>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${cfg.color}`}>
                      {rx.status === "refill_requested" ? "Refill Pending" : rx.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{rx.frequency}{rx.duration ? ` · ${rx.duration}` : ""}</p>
                  <p className="text-xs text-gray-400">
                    Prescribed by {rx.doctorName ?? "Doctor"} · {format(new Date(rx.issuedAt), "MMM d, yyyy")}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setExpanded(isExpanded ? null : rx.id)}
                    className="p-2 rounded-lg hover:bg-gray-50 text-gray-400"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                  {rx.status === "active" && refillsLeft > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8 border-teal-200 text-teal-700 hover:bg-teal-50"
                      onClick={() => handleRefill(rx.id)}
                      disabled={isPending}
                    >
                      <RefreshCw className="w-3 h-3 mr-1" /> Refill ({refillsLeft})
                    </Button>
                  )}
                </div>
              </div>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: "auto" }}
                    exit={{ height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 pt-0 border-t border-gray-50 grid grid-cols-2 gap-3 text-sm">
                      {rx.instructions && (
                        <div className="col-span-2">
                          <p className="text-xs text-gray-400 mb-1">Instructions</p>
                          <p className="text-gray-600">{rx.instructions}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Issued</p>
                        <p className="text-gray-700">{format(new Date(rx.issuedAt), "MMM d, yyyy")}</p>
                      </div>
                      {rx.expiresAt && (
                        <div>
                          <p className="text-xs text-gray-400 mb-1">Expires</p>
                          <p className="text-gray-700">{format(new Date(rx.expiresAt), "MMM d, yyyy")}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Refills Remaining</p>
                        <p className="text-gray-700">{refillsLeft} of {rx.refillsAllowed ?? 0}</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <FileText className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No prescriptions found</p>
        </div>
      )}
    </div>
  );
}
