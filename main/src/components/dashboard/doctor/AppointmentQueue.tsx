"use client";

import { useState } from "react";
import { 
  Clock, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  Video, 
  MoreVertical,
  Search,
  Filter,
  User,
  ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { updateAppointmentStatus } from "@/app/dashboard/doctor/_actions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Appointment {
  id: string;
  scheduledAt: Date;
  durationMinutes: number;
  type: string;
  status: string;
  reasonForVisit: string | null;
  patientName: string | null;
  patientEmail: string | null;
}

interface AppointmentQueueProps {
  initialAppointments: Appointment[];
}

export default function AppointmentQueue({ initialAppointments }: AppointmentQueueProps) {
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filteredAppointments = appointments.filter((appt) => {
    const matchesFilter = filter === "all" || appt.status === filter;
    const matchesSearch = 
      appt.patientName?.toLowerCase().includes(search.toLowerCase()) ||
      appt.patientEmail?.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleStatusChange = async (appointmentId: string, status: "confirmed" | "cancelled" | "completed") => {
    try {
      await updateAppointmentStatus(appointmentId, status);
      setAppointments((prev) => 
        prev.map((appt) => appt.id === appointmentId ? { ...appt, status } : appt)
      );
      toast.success(`Appointment marked as ${status}`);
    } catch (error) {
      toast.error("Failed to update appointment status");
      console.error(error);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200">Pending</Badge>;
      case "confirmed":
        return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200">Confirmed</Badge>;
      case "completed":
        return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200">Completed</Badge>;
      case "cancelled":
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input 
            placeholder="Search by patient name or email..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-white border-gray-100 focus:ring-blue-500 rounded-xl"
          />
        </div>
        
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-hide">
          {["all", "pending", "confirmed", "completed", "cancelled"].map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full capitalize px-4 h-8 text-xs font-semibold transition-all",
                filter === f ? "bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-100 border-0" : "bg-white border-gray-100 text-gray-500 hover:bg-gray-50"
              )}
            >
              {f}
            </Button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden min-h-[400px]">
        {filteredAppointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
              <Calendar className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">No appointments found</h3>
            <p className="text-sm text-gray-500">Try adjusting your filters or search terms.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-50">
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Patient</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Schedule</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredAppointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-gray-50/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0 border border-blue-100 shadow-sm">
                          <User className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 truncate">{appt.patientName || "Anonymous"}</p>
                          <p className="text-xs text-gray-500 truncate">{appt.patientEmail}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-gray-900 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-blue-500" />
                          {new Date(appt.scheduledAt).toLocaleDateString("en-US", { 
                            month: "short", 
                            day: "numeric", 
                            year: "numeric" 
                          })}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          {new Date(appt.scheduledAt).toLocaleTimeString("en-US", { 
                            hour: "numeric", 
                            minute: "2-digit", 
                            hour12: true 
                          })} 
                          ({appt.durationMinutes}m)
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold capitalize",
                        appt.type === "video" ? "bg-teal-50 text-teal-700" : "bg-indigo-50 text-indigo-700"
                      )}>
                        {appt.type === "video" ? <Video className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                        {appt.type}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(appt.status)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:bg-gray-100 rounded-full">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 p-1 rounded-xl shadow-xl border-gray-100">
                          {appt.status === "pending" && (
                            <DropdownMenuItem 
                              className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg text-blue-600 focus:bg-blue-50 focus:text-blue-700 cursor-pointer"
                              onClick={() => handleStatusChange(appt.id, "confirmed")}
                            >
                              <CheckCircle className="w-4 h-4" /> Confirm Appointment
                            </DropdownMenuItem>
                          )}
                          {appt.status === "confirmed" && (
                            <DropdownMenuItem 
                              className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg text-emerald-600 focus:bg-emerald-50 focus:text-emerald-700 cursor-pointer"
                              onClick={() => handleStatusChange(appt.id, "completed")}
                            >
                              <CheckCircle className="w-4 h-4" /> Mark as Completed
                            </DropdownMenuItem>
                          )}
                          {(appt.status === "pending" || appt.status === "confirmed") && (
                            <DropdownMenuItem 
                              className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg text-red-600 focus:bg-red-50 focus:text-red-700 cursor-pointer"
                              onClick={() => handleStatusChange(appt.id, "cancelled")}
                            >
                              <XCircle className="w-4 h-4" /> Cancel Appointment
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg text-gray-600 focus:bg-gray-50 focus:text-gray-700 cursor-pointer">
                            <ExternalLink className="w-4 h-4" /> View Patient Profile
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
