"use client";

import { motion } from "framer-motion";
import { Video, Calendar, FileText, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { format } from "date-fns";

interface Consultation {
  id: string;
  diagnosis: string | null;
  notes: string | null;
  followUpDate: Date | null;
  createdAt: Date;
  appointmentId: string;
  doctorName: string | null;
  doctorImage: string | null;
  specialty: string | null;
  appointmentType: string | null;
  scheduledAt: Date | null;
}

export default function ConsultationsClient({
  consultations,
}: {
  consultations: Consultation[];
}) {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      {consultations.map((c, i) => (
        <motion.div
          key={c.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-xl shrink-0">
              {c.doctorImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.doctorImage} alt="" className="w-12 h-12 rounded-full object-cover" />
              ) : (
                "👨‍⚕️"
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-gray-900">{c.doctorName ?? "Doctor"}</p>
                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  Completed
                </span>
              </div>
              <p className="text-xs text-gray-500">{c.specialty}</p>
              {c.scheduledAt && (
                <div className="flex items-center gap-1 mt-1 text-xs text-gray-400">
                  <Calendar className="w-3 h-3" />
                  {format(new Date(c.scheduledAt), "MMMM d, yyyy")}
                  {c.appointmentType && (
                    <span className="ml-2 flex items-center gap-1">
                      <Video className="w-3 h-3" />
                      {c.appointmentType === "video" ? "Video" : c.appointmentType}
                    </span>
                  )}
                </div>
              )}
              {c.diagnosis && (
                <p className="text-sm text-gray-600 mt-2">
                  <span className="font-medium">Diagnosis:</span> {c.diagnosis}
                </p>
              )}
              {c.followUpDate && (
                <p className="text-xs text-amber-600 mt-1">
                  Follow-up: {format(new Date(c.followUpDate), "MMM d, yyyy")}
                </p>
              )}
            </div>
            <Link href={`/dashboard/patient/consultations/${c.id}`}>
              <Button variant="ghost" size="sm" className="text-teal-600 text-xs gap-1 shrink-0">
                View <ArrowRight className="w-3 h-3" />
              </Button>
            </Link>
          </div>
        </motion.div>
      ))}

      {consultations.length === 0 && (
        <div className="text-center py-16">
          <Video className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400">No consultations yet</p>
          <Link href="/dashboard/patient/find-doctor">
            <Button variant="ghost" size="sm" className="text-teal-600 mt-2">
              Book your first appointment
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
