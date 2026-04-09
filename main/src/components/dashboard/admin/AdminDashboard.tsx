"use client";

import { useState } from "react";
import { Users, ShieldCheck, UserX, Activity } from "lucide-react";
import { cn } from "@/lib/utils";
import type { User } from "@/lib/db/schema";

interface AdminDashboardProps {
  users: User[];
  currentUserId: string;
}

export default function AdminDashboard({
  users,
  currentUserId,
}: AdminDashboardProps) {
  const [search, setSearch] = useState("");

  const admins = users.filter((u) => u.role === "admin");
  const doctors = users.filter((u) => u.userType === "doctor");
  const patients = users.filter((u) => u.userType === "patient");
  const pending = users.filter((u) => !u.userType && u.role !== "admin");
  const banned = users.filter((u) => u.banned);

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  const stats = [
    { label: "Total Users", value: users.length, icon: Users, color: "blue" },
    { label: "Admins", value: admins.length, icon: ShieldCheck, color: "purple" },
    { label: "Doctors", value: doctors.length, icon: Activity, color: "teal" },
    { label: "Patients", value: patients.length, icon: Users, color: "green" },
    { label: "Pending", value: pending.length, icon: Users, color: "yellow" },
    { label: "Banned", value: banned.length, icon: UserX, color: "red" },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white rounded-2xl border border-gray-100 p-4 flex flex-col gap-2"
          >
            <div
              className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center",
                `bg-${color}-50`
              )}
            >
              <Icon className={cn("w-5 h-5", `text-${color}-600`)} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Users table */}
      <div className="bg-white rounded-2xl border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4">
          <h2 className="font-semibold text-gray-900">All Users</h2>
          <input
            type="search"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64 px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wide">
                <th className="text-left px-6 py-3 font-medium">Name</th>
                <th className="text-left px-6 py-3 font-medium">Email</th>
                <th className="text-left px-6 py-3 font-medium">Role</th>
                <th className="text-left px-6 py-3 font-medium">User Type</th>
                <th className="text-left px-6 py-3 font-medium">Status</th>
                <th className="text-left px-6 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr
                  key={u.id}
                  className={cn(
                    "border-b border-gray-50 hover:bg-gray-50 transition-colors",
                    u.id === currentUserId && "bg-teal-50/40"
                  )}
                >
                  <td className="px-6 py-3.5 font-medium text-gray-900">
                    {u.name}
                    {u.id === currentUserId && (
                      <span className="ml-2 text-xs text-teal-600">(you)</span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-gray-600">{u.email}</td>
                  <td className="px-6 py-3.5">
                    <span
                      className={cn(
                        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                        u.role === "admin"
                          ? "bg-purple-100 text-purple-700"
                          : "bg-gray-100 text-gray-600"
                      )}
                    >
                      {u.role ?? "user"}
                    </span>
                  </td>
                  <td className="px-6 py-3.5">
                    {u.userType ? (
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                          u.userType === "doctor"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-teal-100 text-teal-700"
                        )}
                      >
                        {u.userType}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-6 py-3.5">
                    {u.banned ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                        Banned
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        Active
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-gray-500 text-xs">
                    {u.createdAt
                      ? new Date(u.createdAt).toLocaleDateString("en-US")
                      : "—"}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-400 text-sm">
                    No users found.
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
