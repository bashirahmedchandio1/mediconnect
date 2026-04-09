import Link from "next/link";
import { CheckCircle } from "lucide-react";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Subscription Activated | MediConnect",
};

export default function BillingSuccessPage() {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="max-w-md w-full mx-auto px-6 py-12 text-center">
        <div className="w-16 h-16 rounded-full bg-teal-50 flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-8 h-8 text-teal-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">You&apos;re all set!</h1>
        <p className="text-gray-500 mb-8">
          Your MediConnect subscription is now active. You can start accepting patient appointments right away.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/dashboard/doctor"
            className="px-6 py-2.5 rounded-xl bg-gray-900 text-white font-medium text-sm hover:bg-gray-800 transition-colors"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/dashboard/doctor/schedule"
            className="px-6 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium text-sm hover:bg-gray-50 transition-colors"
          >
            Set My Schedule
          </Link>
        </div>
      </div>
    </div>
  );
}
