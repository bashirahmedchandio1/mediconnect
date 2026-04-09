import { getDoctorPrescriptions, getDoctorPatients } from "@/app/dashboard/doctor/_actions";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import PrescriptionWriter from "@/components/dashboard/doctor/PrescriptionWriter";
import { 
  ClipboardList, 
  History, 
  Search, 
  Filter, 
  MoreVertical, 
  Pill,
  User,
  Calendar,
  CheckCircle,
  Clock,
  XCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Prescriptions | MediConnect",
  description: "Issue and manage digital prescriptions with AI safety checks.",
};

export default async function DoctorPrescriptionsPage() {
  const [prescriptions, patients] = await Promise.all([
    getDoctorPrescriptions(),
    getDoctorPatients(),
  ]);

  return (
    <div className="w-full h-full overflow-y-auto pb-20">
      <DashboardHeader 
        title="Prescription Central"
        subtitle="Issue new digital prescriptions and manage history with AI clinical assistance."
      />
      
      <div className="p-6 space-y-12">
        {/* Prescription Writer Section */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <h2 className="text-xl font-bold text-gray-900">New Prescription</h2>
          </div>
          <PrescriptionWriter patients={patients} />
        </section>

        {/* History Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <History className="w-5 h-5 text-gray-400" />
              Prescription History
            </h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="rounded-xl border-gray-100 text-xs text-gray-500">
                <Filter className="w-3.5 h-3.5 mr-1.5" /> Filter
              </Button>
              <Button variant="outline" size="sm" className="rounded-xl border-gray-100 text-xs text-gray-500">
                <Search className="w-3.5 h-3.5 mr-1.5" /> Search
              </Button>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            {prescriptions.length === 0 ? (
              <div className="py-20 text-center italic text-gray-400">
                No prescriptions have been issued yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50/50 border-b border-gray-50">
                      <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Patient</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Medication</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Usage</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Date Issued</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {prescriptions.map((rx) => (
                      <tr key={rx.id} className="hover:bg-gray-50/30 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0 border border-blue-100">
                              <User className="w-4 h-4" />
                            </div>
                            <p className="font-bold text-gray-900 text-sm">{rx.patientName}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Pill className="w-3.5 h-3.5 text-blue-500" />
                            <p className="font-bold text-gray-900 text-sm">{rx.medicationName}</p>
                            <span className="text-xs text-gray-400 font-medium">({rx.dosage})</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-xs text-gray-500 font-medium">
                            {rx.frequency} · {rx.duration || "N/A"}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          {rx.status === "active" ? (
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200">Active</Badge>
                          ) : rx.status === "expired" ? (
                            <Badge className="bg-gray-100 text-gray-400 hover:bg-gray-100 border-gray-200">Expired</Badge>
                          ) : (
                            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200 uppercase text-[10px]">Refill Req</Badge>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2 text-xs text-gray-500 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            {new Date(rx.issuedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
