"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  ChevronRight,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";

type VerificationStatus =
  | "unverified"
  | "documents_submitted"
  | "under_review"
  | "verified"
  | "rejected";

interface VerificationRow {
  profileId: string;
  userId: string;
  specialty: string;
  licenseNumber: string | null;
  verificationStatus: string;
  rejectionReason: string | null;
  updatedAt: Date;
  createdAt: Date;
  name: string | null;
  email: string | null;
}

interface VerificationQueueProps {
  rows: VerificationRow[];
}

const STATUS_CONFIG: Record<
  VerificationStatus,
  { label: string; color: string; icon: React.ElementType }
> = {
  unverified:            { label: "Not started",       color: "bg-gray-100 text-gray-600",     icon: Clock },
  documents_submitted:   { label: "Pending review",    color: "bg-blue-100 text-blue-700",     icon: Clock },
  under_review:          { label: "Needs more info",   color: "bg-amber-100 text-amber-700",   icon: AlertTriangle },
  verified:              { label: "Verified",           color: "bg-teal-100 text-teal-700",     icon: CheckCircle2 },
  rejected:              { label: "Rejected",           color: "bg-red-100 text-red-700",       icon: XCircle },
};

const FILTER_TABS = [
  { key: "all",                  label: "All" },
  { key: "documents_submitted",  label: "Pending" },
  { key: "under_review",         label: "Needs Info" },
  { key: "rejected",             label: "Rejected" },
  { key: "unverified",           label: "Not Started" },
];

export default function VerificationQueue({ rows }: VerificationQueueProps) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = rows.filter((r) => {
    if (filter !== "all" && r.verificationStatus !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        r.name?.toLowerCase().includes(q) ||
        r.email?.toLowerCase().includes(q) ||
        r.specialty?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pendingCount = rows.filter((r) => r.verificationStatus === "documents_submitted").length;

  return (
    <div className="p-6 space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Applications",  value: rows.length,                                                          color: "blue" },
          { label: "Pending Review",       value: rows.filter((r) => r.verificationStatus === "documents_submitted").length, color: "indigo" },
          { label: "Needs More Info",      value: rows.filter((r) => r.verificationStatus === "under_review").length,        color: "amber" },
          { label: "Rejected",             value: rows.filter((r) => r.verificationStatus === "rejected").length,            color: "red" },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="bg-white rounded-2xl border border-gray-100 p-4"
          >
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Table card */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {/* Toolbar */}
        <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center gap-3">
          {/* Filter tabs */}
          <div className="flex gap-1 flex-wrap">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors",
                  filter === tab.key
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                )}
              >
                {tab.label}
                {tab.key === "documents_submitted" && pendingCount > 0 && (
                  <span className="ml-1.5 bg-white text-blue-600 rounded-full px-1.5 py-0.5 text-xs font-bold">
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              type="search"
              placeholder="Search name, email, specialty…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 w-56"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wide">
                <th className="text-left px-5 py-3 font-medium">Doctor</th>
                <th className="text-left px-5 py-3 font-medium">Specialty</th>
                <th className="text-left px-5 py-3 font-medium">Status</th>
                <th className="text-left px-5 py-3 font-medium">Submitted</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const status =
                  STATUS_CONFIG[row.verificationStatus as VerificationStatus] ??
                  STATUS_CONFIG.unverified;
                const StatusIcon = status.icon;
                return (
                  <tr
                    key={row.userId}
                    className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-gray-900">{row.name ?? "—"}</p>
                      <p className="text-xs text-gray-400">{row.email ?? "—"}</p>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600 text-sm">
                      {row.specialty || <span className="text-gray-300">Not set</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
                          status.color
                        )}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {status.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-500">
                      {row.updatedAt
                        ? new Date(row.updatedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/dashboard/admin/verifications/${row.userId}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                      >
                        Review
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-gray-400 text-sm">
                    No verification applications found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
