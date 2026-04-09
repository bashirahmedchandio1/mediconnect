"use client";

import { Star, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface Doctor {
  userId: string;
  name: string | null;
  image: string | null;
  specialty: string;
  rating: string | null;
  reviewCount: number | null;
  consultationFee: string | null;
}

interface DoctorSuggestionsProps {
  doctors: Doctor[];
}

export default function DoctorSuggestions({ doctors }: DoctorSuggestionsProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h3 className="font-bold text-gray-900">Suggested Doctors</h3>
        <Link href="/dashboard/patient/find-doctor">
          <Button variant="ghost" size="sm" className="text-teal-600 text-xs gap-1">
            Browse all <ArrowRight className="w-3 h-3" />
          </Button>
        </Link>
      </div>
      <div className="divide-y divide-gray-50">
        {doctors.map((doc) => (
          <div key={doc.userId} className="px-5 py-3.5 flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-sm shrink-0 overflow-hidden">
              {doc.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={doc.image} alt="" className="w-9 h-9 rounded-full object-cover" />
              ) : (
                "👩‍⚕️"
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900">{doc.name}</p>
              <p className="text-xs text-gray-500">{doc.specialty}</p>
            </div>
            <div className="text-right shrink-0">
              <div className="flex items-center gap-0.5 justify-end">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span className="text-xs font-medium text-gray-600">
                  {Number(doc.rating ?? 0).toFixed(1)}
                </span>
              </div>
              {doc.consultationFee && (
                <span className="text-xs text-gray-400">${doc.consultationFee}</span>
              )}
            </div>
            <Link href={`/dashboard/patient/find-doctor?doctor=${doc.userId}`}>
              <Button
                size="sm"
                variant="outline"
                className="text-xs h-8 border-teal-200 text-teal-700 hover:bg-teal-50 shrink-0"
              >
                Book
              </Button>
            </Link>
          </div>
        ))}
      </div>
      {doctors.length === 0 && (
        <p className="text-center text-sm text-gray-400 py-8">No doctors available yet</p>
      )}
    </div>
  );
}
