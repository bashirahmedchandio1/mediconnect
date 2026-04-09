"use client";

import { useState, useTransition, useEffect } from "react";
import Image from "next/image";
import {
  Search,
  X,
  Star,
  Stethoscope,
  DollarSign,
  Clock,
  Award,
  Mail,
  Hash,
  Users,
  Globe,
  CalendarDays,
  ShieldOff,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  suspendDoctor,
  reactivateDoctor,
  type DoctorDirectoryRow,
} from "@/app/dashboard/admin/_actions";

// ─── Types ───────────────────────────────────────────────────────────────────

type FilterKey = "all" | "active" | "suspended" | "pending";

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "suspended", label: "Suspended" },
  { key: "pending", label: "Pending Verification" },
];

// ─── Status badge helpers ────────────────────────────────────────────────────

function getStatusInfo(doctor: DoctorDirectoryRow) {
  if (doctor.banned) {
    return {
      label: "Suspended",
      className: "bg-red-100 text-red-700",
      key: "suspended" as FilterKey,
    };
  }
  if (doctor.verificationStatus !== "verified") {
    return {
      label: "Pending Verification",
      className: "bg-yellow-100 text-yellow-700",
      key: "pending" as FilterKey,
    };
  }
  return {
    label: "Active",
    className: "bg-green-100 text-green-700",
    key: "active" as FilterKey,
  };
}

// ─── Star Rating ─────────────────────────────────────────────────────────────

function StarRating({ rating }: { rating: string | null }) {
  const value = parseFloat(rating ?? "0");
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            "w-3 h-3",
            i <= Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-200 text-gray-200"
          )}
        />
      ))}
      <span className="ml-1 text-xs text-gray-500">{value.toFixed(1)}</span>
    </span>
  );
}

// ─── Avatar ──────────────────────────────────────────────────────────────────

function DoctorAvatar({
  src,
  name,
  size = 48,
}: {
  src: string | null | undefined;
  name: string | null;
  size?: number;
}) {
  const initials = (name ?? "?")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  if (src) {
    return (
      <Image
        src={src}
        alt={name ?? "Doctor"}
        width={size}
        height={size}
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-semibold text-sm shrink-0"
      style={{ width: size, height: size }}
    >
      {initials}
    </div>
  );
}

// ─── Doctor Card ─────────────────────────────────────────────────────────────

function DoctorCard({
  doctor,
  onViewDetails,
}: {
  doctor: DoctorDirectoryRow;
  onViewDetails: (doctor: DoctorDirectoryRow) => void;
}) {
  const status = getStatusInfo(doctor);
  const fee = doctor.consultationFee ? `$${parseFloat(doctor.consultationFee).toFixed(0)}` : "—";

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 flex flex-col gap-3">
      {/* Top row */}
      <div className="flex items-start gap-3">
        <DoctorAvatar src={doctor.profilePhotoUrl ?? doctor.image} name={doctor.name} size={48} />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate">{doctor.name ?? "—"}</p>
          <p className="text-xs text-gray-500 truncate">{doctor.specialty || "No specialty"}</p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full text-xs font-medium px-2.5 py-0.5",
            status.className
          )}
        >
          {status.label}
        </span>
      </div>

      {/* Rating */}
      <StarRating rating={doctor.rating} />

      {/* Meta */}
      <div className="grid grid-cols-2 gap-1.5 text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 shrink-0 text-gray-400" />
          {doctor.yearsExperience ?? 0} yrs exp
        </span>
        <span className="flex items-center gap-1.5">
          <DollarSign className="w-3.5 h-3.5 shrink-0 text-gray-400" />
          {fee} / consult
        </span>
      </div>

      {/* Action */}
      <button
        onClick={() => onViewDetails(doctor)}
        className="w-full mt-1 py-2 rounded-xl bg-teal-50 text-teal-700 text-xs font-medium hover:bg-teal-100 transition-colors"
      >
        View Details
      </button>
    </div>
  );
}

// ─── Slide-over Detail Panel ──────────────────────────────────────────────────

function DoctorDetailPanel({
  doctor,
  onClose,
}: {
  doctor: DoctorDirectoryRow;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const status = getStatusInfo(doctor);
  const languages = Array.isArray(doctor.languages) ? (doctor.languages as string[]) : [];
  const fee = doctor.consultationFee ? `$${parseFloat(doctor.consultationFee).toFixed(2)}` : "—";

  function handleSuspend() {
    if (!doctor.userId) return;
    startTransition(async () => {
      await suspendDoctor(doctor.userId!);
      onClose();
    });
  }

  function handleReactivate() {
    if (!doctor.userId) return;
    startTransition(async () => {
      await reactivateDoctor(doctor.userId!);
      onClose();
    });
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 w-[420px] max-w-full bg-white shadow-xl z-50 flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-gray-900">Doctor Profile</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-500 transition-colors"
            aria-label="Close panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-5 space-y-5">
          {/* Avatar + name */}
          <div className="flex items-center gap-4">
            <DoctorAvatar
              src={doctor.profilePhotoUrl ?? doctor.image}
              name={doctor.name}
              size={64}
            />
            <div>
              <p className="font-bold text-gray-900 text-lg">{doctor.name ?? "—"}</p>
              <p className="text-sm text-gray-500">{doctor.specialty || "No specialty"}</p>
              <span
                className={cn(
                  "mt-1 inline-block rounded-full text-xs font-medium px-2.5 py-0.5",
                  status.className
                )}
              >
                {status.label}
              </span>
            </div>
          </div>

          {/* Info rows */}
          <div className="space-y-2.5">
            <InfoRow icon={Mail} label="Email" value={doctor.email ?? "—"} />
            <InfoRow icon={Hash} label="License" value={doctor.licenseNumber ?? "—"} />
            <InfoRow icon={Clock} label="Experience" value={`${doctor.yearsExperience ?? 0} years`} />
            <InfoRow icon={DollarSign} label="Consultation fee" value={fee} />
            <InfoRow
              icon={Star}
              label="Rating"
              value={`${parseFloat(doctor.rating ?? "0").toFixed(1)} (${doctor.reviewCount ?? 0} reviews)`}
            />
            <InfoRow icon={Users} label="Total consultations" value={String(doctor.totalConsultations ?? 0)} />
            <InfoRow
              icon={Globe}
              label="Languages"
              value={languages.length > 0 ? languages.join(", ") : "—"}
            />
            <InfoRow
              icon={CalendarDays}
              label="Joined"
              value={
                doctor.createdAt
                  ? new Date(doctor.createdAt).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "—"
              }
            />
            <InfoRow
              icon={Award}
              label="Verification"
              value={doctor.verificationStatus ?? "—"}
            />
            <InfoRow
              icon={Stethoscope}
              label="Accepting patients"
              value={doctor.isAcceptingPatients ? "Yes" : "No"}
            />
          </div>

          {/* Bio */}
          {doctor.bio && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Bio</p>
              <p className="text-sm text-gray-700 leading-relaxed">{doctor.bio}</p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-4">
          {doctor.banned ? (
            <button
              onClick={handleReactivate}
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-60 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              {isPending ? "Reactivating…" : "Reactivate Doctor"}
            </button>
          ) : (
            <button
              onClick={handleSuspend}
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100 disabled:opacity-60 transition-colors"
            >
              <ShieldOff className="w-4 h-4" />
              {isPending ? "Suspending…" : "Suspend Doctor"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm text-gray-800 break-words">{value}</p>
      </div>
    </div>
  );
}

// ─── Main DoctorDirectory component ─────────────────────────────────────────

interface DoctorDirectoryProps {
  doctors: DoctorDirectoryRow[];
}

export default function DoctorDirectory({ doctors }: DoctorDirectoryProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selected, setSelected] = useState<DoctorDirectoryRow | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    if (selected) document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [selected]);

  const filtered = doctors.filter((d) => {
    // Status filter
    if (filter !== "all" && getStatusInfo(d).key !== filter) return false;
    // Search
    if (search) {
      const q = search.toLowerCase();
      return (
        d.name?.toLowerCase().includes(q) ||
        d.email?.toLowerCase().includes(q) ||
        d.specialty?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Stats
  const total = doctors.length;
  const active = doctors.filter((d) => getStatusInfo(d).key === "active").length;
  const suspended = doctors.filter((d) => d.banned).length;
  const pending = doctors.filter((d) => getStatusInfo(d).key === "pending").length;

  return (
    <div className="p-6 space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Doctors", value: total, color: "blue" },
          { label: "Active", value: active, color: "green" },
          { label: "Pending Verification", value: pending, color: "yellow" },
          { label: "Suspended", value: suspended, color: "red" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Filter buttons */}
        <div className="flex gap-1.5 flex-wrap">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors",
                filter === tab.key
                  ? "bg-teal-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}
            >
              {tab.label}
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
            className="pl-8 pr-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-400 w-56"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-400 text-sm">
          No doctors found.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((doctor) => (
            <DoctorCard
              key={doctor.userId}
              doctor={doctor}
              onViewDetails={setSelected}
            />
          ))}
        </div>
      )}

      {/* Slide-over */}
      {selected && (
        <DoctorDetailPanel
          doctor={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
