"use client";

import Link from "next/link";
import { CheckCircle, XCircle } from "lucide-react";

interface PaymentStatusProps {
  status: "success" | "cancelled" | "failed";
  appointmentId?: string;
}

export function PaymentStatus({ status, appointmentId }: PaymentStatusProps) {
  if (status === "success") {
    return (
      <div className="bg-teal-50 border border-teal-100 rounded-2xl px-5 py-4 flex items-start gap-3">
        <CheckCircle className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-teal-800">Payment confirmed!</p>
          <p className="text-xs text-teal-600 mt-0.5">
            Your appointment is confirmed. You&apos;ll receive a confirmation email shortly.
          </p>
          {appointmentId && (
            <Link
              href={`/dashboard/patient/appointments`}
              className="inline-block mt-2 text-xs font-medium text-teal-700 underline underline-offset-2"
            >
              View appointments
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-red-50 border border-red-100 rounded-2xl px-5 py-4 flex items-start gap-3">
      <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-red-800">
          {status === "cancelled" ? "Payment cancelled" : "Payment failed"}
        </p>
        <p className="text-xs text-red-600 mt-0.5">
          {status === "cancelled"
            ? "You cancelled the payment. Your appointment has not been confirmed."
            : "Your payment could not be processed. Please try again."}
        </p>
      </div>
    </div>
  );
}
