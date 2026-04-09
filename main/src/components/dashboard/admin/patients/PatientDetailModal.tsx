"use client";

import { useTransition } from "react";
import Image from "next/image";
import { X, Calendar, ClipboardList, ShieldAlert, ShieldCheck, Mail, Activity, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { type PatientDirectoryRow, banPatient, unbanPatient } from "@/app/dashboard/admin/_actions";

export function PatientDetailModal({
  patient,
  onClose,
}: {
  patient: PatientDirectoryRow;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();

  function handleBan() {
    if (!patient.userId) return;
    startTransition(async () => {
      await banPatient(patient.userId);
      onClose();
    });
  }

  function handleUnban() {
    if (!patient.userId) return;
    startTransition(async () => {
      await unbanPatient(patient.userId);
      onClose();
    });
  }

  const initials = (patient.name ?? "?")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} aria-hidden="true" />
      <div className="fixed inset-y-0 right-0 w-[420px] max-w-full bg-white shadow-xl z-50 flex flex-col overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-gray-900">Patient Profile</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 p-5 space-y-6">
          <div className="flex items-center gap-4">
            {patient.image ? (
              <Image
                src={patient.image}
                alt={patient.name ?? "Patient"}
                width={64}
                height={64}
                className="rounded-full object-cover w-16 h-16"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xl shrink-0">
                {initials}
              </div>
            )}
            <div>
              <p className="font-bold text-gray-900 text-lg">{patient.name ?? "—"}</p>
              <p className="text-sm text-gray-500 flex items-center gap-1.5 mt-0.5">
                <Mail className="w-3.5 h-3.5" />
                {patient.email ?? "—"}
              </p>
              <span
                className={cn(
                  "mt-2 inline-block rounded-full text-xs font-medium px-2.5 py-0.5",
                  patient.banned ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                )}
              >
                {patient.banned ? "Banned" : "Active"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <StatCard icon={Calendar} label="Join Date" value={patient.createdAt ? new Date(patient.createdAt).toLocaleDateString() : "—"} />
            <StatCard icon={Activity} label="Last Appt" value={patient.lastAppointmentDate ? new Date(patient.lastAppointmentDate).toLocaleDateString() : "—"} />
            <StatCard icon={ClipboardList} label="Total Appts" value={patient.totalAppointments?.toString() ?? "0"} />
            <StatCard icon={FileText} label="Health Records" value={patient.healthRecordsCount?.toString() ?? "0"} />
            <StatCard icon={ShieldAlert} label="Active Rx" value={patient.activePrescriptionsCount?.toString() ?? "0"} />
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-4">
          {patient.banned ? (
            <button
              onClick={handleUnban}
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 disabled:opacity-60 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              {isPending ? "Unbanning…" : "Unban Patient"}
            </button>
          ) : (
            <button
              onClick={handleBan}
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100 disabled:opacity-60 transition-colors"
            >
              <ShieldAlert className="w-4 h-4" />
              {isPending ? "Banning…" : "Ban Patient"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
      <div className="flex items-center gap-2 mb-1 text-gray-500">
        <Icon className="w-4 h-4" />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="text-lg font-semibold text-gray-900">{value}</p>
    </div>
  );
}
