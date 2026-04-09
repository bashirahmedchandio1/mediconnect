"use client";

import { Calendar, Video, FileText, Clock, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { format } from "date-fns";

interface ConsultationDetailProps {
  consultation: {
    id: string;
    diagnosis: string | null;
    notes: string | null;
    followUpDate: Date | null;
    recordingUrl: string | null;
    transcriptUrl: string | null;
    createdAt: Date;
    doctorName: string | null;
    doctorImage: string | null;
    specialty: string | null;
    appointmentType: string | null;
    scheduledAt: Date | null;
    reasonForVisit: string | null;
  };
}

export default function ConsultationDetail({ consultation }: ConsultationDetailProps) {
  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <Link href="/dashboard/patient/consultations">
        <Button variant="ghost" size="sm" className="text-gray-500 gap-1 -ml-2">
          <ArrowLeft className="w-4 h-4" /> Back to Consultations
        </Button>
      </Link>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Doctor info */}
        <div className="p-6 border-b border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center text-2xl shrink-0">
            {consultation.doctorImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={consultation.doctorImage} alt="" className="w-14 h-14 rounded-full object-cover" />
            ) : "👨‍⚕️"}
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">{consultation.doctorName}</h3>
            <p className="text-sm text-gray-500">{consultation.specialty}</p>
            {consultation.scheduledAt && (
              <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
                <Calendar className="w-3 h-3" />
                {format(new Date(consultation.scheduledAt), "MMMM d, yyyy 'at' h:mm a")}
              </div>
            )}
          </div>
        </div>

        <div className="p-6 space-y-5">
          {consultation.reasonForVisit && (
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-1">Reason for Visit</h4>
              <p className="text-sm text-gray-600">{consultation.reasonForVisit}</p>
            </div>
          )}

          {consultation.diagnosis && (
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-1">Diagnosis</h4>
              <p className="text-sm text-gray-600">{consultation.diagnosis}</p>
            </div>
          )}

          {consultation.notes && (
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-1">Doctor&apos;s Notes</h4>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{consultation.notes}</p>
            </div>
          )}

          {consultation.followUpDate && (
            <div className="bg-amber-50 rounded-xl p-4 flex items-center gap-3">
              <Clock className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-800">Follow-up Required</p>
                <p className="text-xs text-amber-600">
                  {format(new Date(consultation.followUpDate), "EEEE, MMMM d, yyyy")}
                </p>
              </div>
              <Link href="/dashboard/patient/find-doctor" className="ml-auto">
                <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white text-xs">
                  Book Follow-up
                </Button>
              </Link>
            </div>
          )}

          {(consultation.recordingUrl || consultation.transcriptUrl) && (
            <div className="pt-4 border-t border-gray-100 space-y-2">
              <h4 className="text-sm font-semibold text-gray-700">Resources</h4>
              {consultation.recordingUrl && (
                <a
                  href={consultation.recordingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-teal-600 hover:text-teal-700"
                >
                  <Video className="w-4 h-4" /> View Recording
                </a>
              )}
              {consultation.transcriptUrl && (
                <a
                  href={consultation.transcriptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-teal-600 hover:text-teal-700"
                >
                  <FileText className="w-4 h-4" /> View Transcript
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
