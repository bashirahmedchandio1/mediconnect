"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Search, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PatientDirectoryRow } from "@/app/dashboard/admin/_actions";
import { PatientDetailModal } from "./PatientDetailModal";

type FilterKey = "all" | "active" | "banned";

export default function PatientDirectory({ patients }: { patients: PatientDirectoryRow[] }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selected, setSelected] = useState<PatientDirectoryRow | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    if (selected) document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [selected]);

  const filtered = patients.filter((p) => {
    if (filter === "banned" && !p.banned) return false;
    if (filter === "active" && p.banned) return false;
    
    if (search) {
      const q = search.toLowerCase();
      return p.name?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q);
    }
    return true;
  });

  const total = patients.length;
  const bannedCount = patients.filter(p => p.banned).length;
  const activeCount = total - bannedCount;

  return (
    <div className="p-6 space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: "Total Patients", value: total },
          { label: "Active", value: activeCount },
          { label: "Banned", value: bannedCount },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1.5 flex-wrap">
          {[
            { key: "all", label: "All" },
            { key: "active", label: "Active" },
            { key: "banned", label: "Banned" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key as FilterKey)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors",
                filter === tab.key
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            type="search"
            placeholder="Search name, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 w-56 lg:w-72"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-5 py-3 font-medium">Patient</th>
                <th className="px-5 py-3 font-medium">Join Date</th>
                <th className="px-5 py-3 font-medium">Appts</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-gray-400">
                    No patients found matching your criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((patient) => (
                  <tr key={patient.userId} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {patient.image ? (
                          <Image src={patient.image} alt="Avatar" width={32} height={32} className="rounded-full w-8 h-8 object-cover" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">
                            {patient.name?.[0]?.toUpperCase() ?? "?"}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900">{patient.name}</p>
                          <p className="text-xs text-gray-500">{patient.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {patient.createdAt ? new Date(patient.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {patient.totalAppointments ?? 0}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                          patient.banned ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                        )}
                      >
                        {patient.banned && <ShieldAlert className="w-3 h-3" />}
                        {patient.banned ? "Banned" : "Active"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => setSelected(patient)}
                        className="text-blue-600 hover:text-blue-800 font-medium text-sm transition-colors"
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <PatientDetailModal patient={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
