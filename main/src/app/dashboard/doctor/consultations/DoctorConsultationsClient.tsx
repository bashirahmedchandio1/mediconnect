"use client";

import { Video } from "lucide-react";
import { format } from "date-fns";

interface Consultation {
  id: string;
  diagnosis: string | null;
  notes: string | null;
  followUpDate: Date | null;
  createdAt: Date;
  appointmentId: string;
  patientName: string | null;
  patientImage: string | null;
  appointmentType: string | null;
  scheduledAt: Date | null;
}

export default function DoctorConsultationsClient({ consultations }: { consultations: Consultation[] }) {
  if (consultations.length === 0) {
    return (
      <div className="p-6 flex flex-col items-center justify-center text-center py-20">
        <Video className="w-12 h-12 text-gray-200 mb-4" />
        <p className="text-gray-500 font-medium">No consultations yet</p>
        <p className="text-sm text-gray-400 mt-1">Your completed consultations will appear here.</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      {consultations.map((c) => (
        <div key={c.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold shrink-0">
              {c.patientName?.charAt(0).toUpperCase() ?? "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900">{c.patientName ?? "Unknown Patient"}</p>
              {c.scheduledAt && (
                <p className="text-sm text-gray-500">{format(new Date(c.scheduledAt), "MMM d, yyyy")}</p>
              )}
              {c.diagnosis && (
                <p className="mt-2 text-sm text-gray-700"><span className="font-medium">Diagnosis:</span> {c.diagnosis}</p>
              )}
              {c.notes && (
                <p className="mt-1 text-sm text-gray-500 line-clamp-2">{c.notes}</p>
              )}
            </div>
            <span className="text-xs text-gray-400 shrink-0">{format(new Date(c.createdAt), "MMM d, yyyy")}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
