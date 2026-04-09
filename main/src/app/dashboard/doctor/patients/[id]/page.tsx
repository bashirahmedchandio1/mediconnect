import { getPatientDetail } from "@/app/dashboard/doctor/_actions";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import PrescriptionWriter from "@/components/dashboard/doctor/PrescriptionWriter";
import { 
  User, 
  Mail, 
  Calendar, 
  History as HistoryIcon, 
  FileText, 
  Pill,
  ArrowLeft,
  Clock,
  BadgeCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default async function PatientDetailPage({ params }: { params: { id: string } }) {
  const { id } = await params;
  const { patient, history, prescriptions } = await getPatientDetail(id);

  return (
    <div className="w-full h-full overflow-y-auto pb-20">
      <div className="p-6 border-b border-gray-50 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard/doctor/patients">
              <Button variant="ghost" size="icon" className="rounded-full hover:bg-gray-100 h-10 w-10">
                <ArrowLeft className="w-5 h-5 text-gray-400" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{patient.name}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Patient Records</span>
                <div className="w-1 h-1 rounded-full bg-gray-300" />
                <span className="text-xs text-gray-500">{patient.email}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
             <Button variant="outline" className="rounded-xl border-gray-100 font-bold text-xs gap-2">
                <BadgeCheck className="w-4 h-4 text-emerald-500" />
                Verified Patient
             </Button>
          </div>
        </div>
      </div>

      <div className="p-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Profile & Stats */}
        <div className="space-y-8">
          <Card className="border-gray-100 shadow-sm rounded-3xl overflow-hidden">
            <CardContent className="p-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-3xl bg-blue-50 border-4 border-white shadow-xl flex items-center justify-center text-blue-600 mb-4">
                  {patient.image ? (
                    <img src={patient.image} alt={patient.name} className="w-full h-full rounded-2xl object-cover" />
                  ) : (
                    <User className="w-12 h-12" />
                  )}
                </div>
                <h3 className="text-xl font-bold text-gray-900">{patient.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{patient.email}</p>
                
                <div className="grid grid-cols-2 gap-4 w-full mt-8 pt-6 border-t border-gray-50">
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Visits</p>
                    <p className="text-lg font-black text-gray-900 mt-1">{history.length}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Prescriptions</p>
                    <p className="text-lg font-black text-gray-900 mt-1">{prescriptions.length}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-100 shadow-sm rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-gray-50 pb-4">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <HistoryIcon className="w-4 h-4 text-blue-600" />
                Appointment History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-50">
                {history.length === 0 ? (
                  <p className="p-6 text-center text-sm text-gray-400 italic">No history found.</p>
                ) : (
                  history.map((h) => (
                    <div key={h.id} className="p-4 hover:bg-gray-50/50 transition-colors">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-gray-900">
                          {new Date(h.scheduledAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                        <div className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                          h.status === "completed" ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-500"
                        )}>
                          {h.status}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 line-clamp-1">{h.reasonForVisit || "Routine Checkup"}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Treatment & Records */}
        <div className="lg:col-span-2 space-y-8">
           <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Pill className="w-5 h-5 text-blue-600" />
                  Treatment & Prescriptions
                </h3>
              </div>
              <PrescriptionWriter patients={[patient]} />
           </div>

           <Card className="border-gray-100 shadow-sm rounded-3xl overflow-hidden">
             <CardHeader className="border-b border-gray-50 pb-4">
               <CardTitle className="text-sm font-bold flex items-center gap-2">
                 <FileText className="w-4 h-4 text-blue-600" />
                 Active Medications
               </CardTitle>
             </CardHeader>
             <CardContent className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {prescriptions.length === 0 ? (
                    <p className="col-span-full py-10 text-center text-sm text-gray-400 italic bg-gray-50/50 rounded-2xl">
                      No active prescriptions issued by you.
                    </p>
                  ) : (
                    prescriptions.map((rx) => (
                      <div key={rx.id} className="p-4 rounded-2xl border border-gray-100 bg-white shadow-sm flex items-start gap-3">
                         <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                            <Pill className="w-5 h-5" />
                         </div>
                         <div className="min-w-0">
                            <h4 className="font-bold text-gray-900 text-sm truncate">{rx.medicationName}</h4>
                            <p className="text-xs text-gray-500 mt-0.5">{rx.dosage}</p>
                            <div className="flex items-center gap-2 mt-2">
                               <a href={`/api/reports/prescription/${rx.id}`} target="_blank" className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-1">
                                  View PDF
                               </a>
                            </div>
                         </div>
                      </div>
                    ))
                  )}
                </div>
             </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}
