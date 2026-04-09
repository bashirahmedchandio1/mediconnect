"use client";

import { useState } from "react";
import { 
  Search, 
  User, 
  Calendar, 
  Mail, 
  MoreVertical, 
  ExternalLink,
  MessageSquare,
  History
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";

interface Patient {
  id: string;
  name: string;
  email: string;
  image: string | null;
  lastAppointment: Date | null;
  totalAppointments: number;
}

interface PatientListProps {
  initialPatients: Patient[];
}

export default function PatientList({ initialPatients }: PatientListProps) {
  const [patients] = useState<Patient[]>(initialPatients);
  const [search, setSearch] = useState("");

  const filteredPatients = patients.filter((p) => 
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input 
          placeholder="Search patients by name or email..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 bg-white border-gray-100 focus:ring-blue-500 rounded-xl"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredPatients.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-gray-100 italic text-gray-400">
            No patients found matching your search.
          </div>
        ) : (
          filteredPatients.map((patient) => (
            <div key={patient.id} className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow group relative">
              <div className="absolute top-4 right-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:bg-gray-100 rounded-full">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 p-1 rounded-xl shadow-xl border-gray-100">
                    <DropdownMenuItem className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg text-blue-600 focus:bg-blue-50 focus:text-blue-700 cursor-pointer">
                      <MessageSquare className="w-4 h-4" /> Message Patient
                    </DropdownMenuItem>
                    <Link href={`/dashboard/doctor/patients/${patient.id}`}>
                      <DropdownMenuItem className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg text-emerald-600 focus:bg-emerald-50 focus:text-emerald-700 cursor-pointer">
                        <History className="w-4 h-4" /> View History
                      </DropdownMenuItem>
                    </Link>
                    <Link href={`/dashboard/doctor/patients/${patient.id}`}>
                      <DropdownMenuItem className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg text-gray-600 focus:bg-gray-50 focus:text-gray-700 cursor-pointer">
                        <ExternalLink className="w-4 h-4" /> Full Profile
                      </DropdownMenuItem>
                    </Link>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0 shadow-sm relative group-hover:scale-105 transition-transform duration-300">
                  {patient.image ? (
                    <img src={patient.image} alt={patient.name} className="w-full h-full rounded-2xl object-cover" />
                  ) : (
                    <User className="w-7 h-7" />
                  )}
                </div>
                <div className="min-w-0 pr-6">
                  <h4 className="font-bold text-gray-900 truncate">{patient.name}</h4>
                  <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                    <Mail className="w-3 h-3" />
                    <span className="truncate">{patient.email}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-gray-50 grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Visits</p>
                  <p className="text-sm font-bold text-gray-900">{patient.totalAppointments}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Last Visit</p>
                  <p className="text-sm font-bold text-gray-900">
                    {patient.lastAppointment ? new Date(patient.lastAppointment).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "N/A"}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex gap-2">
                <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl h-9 text-xs font-bold transition-all shadow-md shadow-blue-100 border-0">
                  Quick View
                </Button>
                <Button variant="outline" className="flex-1 rounded-xl h-9 text-xs font-bold border-gray-100 text-gray-500 hover:bg-gray-50 hover:text-gray-700">
                  Records
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
