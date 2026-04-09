"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Lock,
  CheckCircle2,
  Circle,
  Clock,
  XCircle,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type VerificationStatus =
  | "unverified"
  | "documents_submitted"
  | "under_review"
  | "verified"
  | "rejected";

interface VerificationGateProps {
  verificationStatus: VerificationStatus;
  rejectionReason?: string | null;
  doctorName: string;
}

const STEPS = [
  { key: "upload",  label: "Upload documents" },
  { key: "review",  label: "Admin review" },
  { key: "active",  label: "Account activated" },
];

function getStepState(
  stepKey: string,
  status: VerificationStatus
): "done" | "active" | "waiting" {
  if (status === "documents_submitted") {
    if (stepKey === "upload") return "done";
    return "waiting";
  }
  if (status === "under_review") {
    if (stepKey === "upload") return "done";
    if (stepKey === "review") return "active";
    return "waiting";
  }
  if (status === "verified") {
    return "done";
  }
  // unverified or rejected
  return "waiting";
}

export default function VerificationGate({
  verificationStatus,
  rejectionReason,
  doctorName,
}: VerificationGateProps) {
  const firstName = doctorName.split(" ")[0];

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-2xl font-bold text-gray-900 mb-1">
          Welcome, Dr. {firstName} 👋
        </h2>
        <p className="text-gray-500 text-sm mb-6">
          Complete your verification to start seeing patients on MediConnect.
        </p>

        {/* Rejection banner */}
        {verificationStatus === "rejected" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-5 rounded-2xl bg-red-50 border border-red-200 p-4 flex gap-3"
          >
            <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-800 text-sm">Verification not approved</p>
              {rejectionReason && (
                <p className="text-red-700 text-sm mt-0.5">{rejectionReason}</p>
              )}
              <p className="text-red-600 text-xs mt-1">
                Please correct the issues and re-submit your documents.
              </p>
            </div>
          </motion.div>
        )}

        {/* Under review note */}
        {verificationStatus === "under_review" && rejectionReason && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-800 text-sm">Additional information requested</p>
              <p className="text-amber-700 text-sm mt-0.5">{rejectionReason}</p>
            </div>
          </motion.div>
        )}

        {/* Main card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <Lock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Verification Required</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                To protect patients and your professional standing.
              </p>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {STEPS.map((step) => {
              const state = getStepState(step.key, verificationStatus);
              return (
                <div key={step.key} className="flex items-center gap-3">
                  {state === "done" ? (
                    <CheckCircle2 className="w-5 h-5 text-teal-500 shrink-0" />
                  ) : state === "active" ? (
                    <Clock className="w-5 h-5 text-blue-500 shrink-0 animate-pulse" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-300 shrink-0" />
                  )}
                  <span
                    className={`text-sm font-medium ${
                      state === "done"
                        ? "text-teal-700"
                        : state === "active"
                        ? "text-blue-700"
                        : "text-gray-400"
                    }`}
                  >
                    {step.label}
                  </span>
                  <span
                    className={`ml-auto text-xs font-medium px-2 py-0.5 rounded-full ${
                      state === "done"
                        ? "bg-teal-50 text-teal-600"
                        : state === "active"
                        ? "bg-blue-50 text-blue-600"
                        : "bg-gray-100 text-gray-400"
                    }`}
                  >
                    {state === "done"
                      ? "Done"
                      : state === "active"
                      ? "In progress"
                      : "Waiting"}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="px-6 pb-6">
            {verificationStatus === "unverified" || verificationStatus === "rejected" ? (
              <Link href="/dashboard/doctor/verify">
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2">
                  {verificationStatus === "rejected" ? "Re-submit Verification" : "Start Verification"}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            ) : verificationStatus === "documents_submitted" ? (
              <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-center">
                <p className="text-sm text-blue-700 font-medium">Documents received</p>
                <p className="text-xs text-blue-500 mt-0.5">
                  Our team will review your submission within 2 business days.
                </p>
              </div>
            ) : verificationStatus === "under_review" ? (
              <Link href="/dashboard/doctor/verify">
                <Button className="w-full bg-amber-500 hover:bg-amber-600 text-white gap-2">
                  Update Documents
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            ) : null}
          </div>
        </div>

        {/* Help text */}
        <p className="text-center text-xs text-gray-400 mt-5">
          Questions about verification?{" "}
          <Link href="mailto:support@mediconnect.com" className="text-blue-500 hover:underline">
            Contact support
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
