"use client";

import { CreditCard, Calendar, Clock, User } from "lucide-react";

interface PaymentSummaryProps {
  doctorName: string;
  specialty?: string;
  scheduledAt: Date | string;
  consultationType: "in-person" | "video" | "phone";
  amountInCents: number;
  currency: string;
  checkoutUrl: string | null;
}

const typeLabel: Record<string, string> = {
  "in-person": "In-Person Visit",
  video: "Video Consultation",
  phone: "Phone Consultation",
};

export function PaymentSummary({
  doctorName,
  specialty,
  scheduledAt,
  consultationType,
  amountInCents,
  currency,
  checkoutUrl,
}: PaymentSummaryProps) {
  const date = new Date(scheduledAt);
  const dateStr = date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const timeStr = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const amountStr = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amountInCents / 100);

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-6 space-y-5 max-w-md">
      <h2 className="text-lg font-bold text-gray-900">Booking Summary</h2>

      <div className="space-y-3">
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <User className="w-4 h-4 text-gray-400 shrink-0" />
          <div>
            <p className="font-medium text-gray-900">Dr. {doctorName}</p>
            {specialty && <p className="text-xs text-gray-400">{specialty}</p>}
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
          <span>{dateStr}</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <Clock className="w-4 h-4 text-gray-400 shrink-0" />
          <span>{timeStr}</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <CreditCard className="w-4 h-4 text-gray-400 shrink-0" />
          <span>{typeLabel[consultationType] ?? consultationType}</span>
        </div>
      </div>

      <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
        <span className="text-sm text-gray-500">Consultation fee</span>
        <span className="text-xl font-bold text-gray-900">{amountStr}</span>
      </div>

      {checkoutUrl ? (
        <a
          href={checkoutUrl}
          className="block w-full py-3 rounded-xl bg-teal-600 text-white font-semibold text-sm text-center hover:bg-teal-700 transition-colors"
        >
          Proceed to Payment
        </a>
      ) : (
        <p className="text-xs text-amber-600 text-center">
          Payment link unavailable. Please contact support.
        </p>
      )}
    </div>
  );
}
