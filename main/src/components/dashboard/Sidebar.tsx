"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Calendar,
  Users,
  FileText,
  MessageSquare,
  Settings,
  LogOut,
  Stethoscope,
  Heart,
  Video,
  ClipboardList,
  UserCircle,
  ShieldCheck,
  BarChart3,
  TrendingUp,
  LifeBuoy,
  HeadphonesIcon,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";

type Role = "patient" | "doctor" | "admin";

const navByRole: Record<
  Role,
  { href: string; label: string; icon: React.ElementType }[]
> = {
  patient: [
    { href: "/dashboard/patient",                label: "Overview",        icon: LayoutDashboard },
    { href: "/dashboard/patient/appointments",   label: "Appointments",   icon: Calendar },
    { href: "/dashboard/patient/find-doctor",    label: "Find a Doctor",  icon: Stethoscope },
    { href: "/dashboard/patient/consultations",  label: "Consultations",  icon: Video },
    { href: "/dashboard/patient/prescriptions",  label: "Prescriptions",  icon: FileText },
    { href: "/dashboard/patient/health-records", label: "Health Records", icon: Heart },
    { href: "/dashboard/patient/messages",       label: "Messages",       icon: MessageSquare },
    { href: "/dashboard/patient/support",        label: "Support",        icon: HeadphonesIcon },
    { href: "/dashboard/patient/profile",        label: "Profile",        icon: UserCircle },
  ],
  doctor: [
    { href: "/dashboard/doctor",                 label: "Overview",        icon: LayoutDashboard },
    { href: "/dashboard/doctor/verify",          label: "Verification",    icon: ShieldCheck },
    { href: "/dashboard/doctor/schedule",        label: "My Schedule",    icon: Calendar },
    { href: "/dashboard/doctor/patients",        label: "My Patients",    icon: Users },
    { href: "/dashboard/doctor/consultations",   label: "Consultations",  icon: Video },
    { href: "/dashboard/doctor/prescriptions",   label: "Prescriptions",  icon: ClipboardList },
    { href: "/dashboard/doctor/messages",        label: "Messages",       icon: MessageSquare },
    { href: "/dashboard/doctor/billing",          label: "Billing",        icon: CreditCard },
    { href: "/dashboard/doctor/support",         label: "Support",        icon: HeadphonesIcon },
    { href: "/dashboard/doctor/profile",         label: "Profile",        icon: UserCircle },
  ],
  admin: [
    { href: "/dashboard/admin",           label: "Overview",        icon: LayoutDashboard },
    { href: "/dashboard/admin/doctors",   label: "Doctors",         icon: Stethoscope },
    { href: "/dashboard/admin/patients",  label: "Patients",        icon: Heart },
    { href: "/dashboard/admin/crm",       label: "CRM",             icon: TrendingUp },
    { href: "/dashboard/admin/support",   label: "Support Tickets", icon: LifeBuoy },
    { href: "/dashboard/admin/analytics", label: "Analytics",       icon: BarChart3 },
    { href: "/dashboard/admin/verifications", label: "Verifications", icon: ShieldCheck },
  ],
};

const roleBadge: Record<Role, { label: string; className: string }> = {
  doctor: { label: "👨‍⚕️ Doctor",  className: "bg-blue-50 text-blue-700" },
  patient: { label: "🧑‍💻 Patient", className: "bg-teal-50 text-teal-700" },
  admin:   { label: "🛡️ Admin",    className: "bg-purple-50 text-purple-700" },
};

const activeColor: Record<Role, string> = {
  doctor:  "bg-blue-50 text-blue-700",
  patient: "bg-teal-50 text-teal-700",
  admin:   "bg-purple-50 text-purple-700",
};

const activeIconColor: Record<Role, string> = {
  doctor:  "text-blue-600",
  patient: "text-teal-600",
  admin:   "text-purple-600",
};

interface SidebarProps {
  role: Role;
  name: string;
  email: string;
  avatarUrl?: string | null;
}

export default function Sidebar({ role, name, email, avatarUrl }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const nav = navByRole[role];
  const badge = roleBadge[role];
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    try {
      setSigningOut(true);
      await authClient.signOut();
      router.refresh();
      router.push("/");
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-gray-100 flex flex-col h-screen sticky top-0 overflow-y-auto">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-gray-100">
        <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center shrink-0">
          <Stethoscope className="w-5 h-5 text-white" />
        </div>
        <span className="font-bold text-gray-900">MediConnect</span>
      </div>

      {/* Role badge */}
      <div className="px-5 py-3">
        <span
          className={cn(
            "inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full",
            badge.className
          )}
        >
          {badge.label}
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 pb-4 space-y-0.5">
        {nav.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href ||
            (href !== `/dashboard/${role}` && href !== "/dashboard/admin" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150",
                active
                  ? activeColor[role]
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <Icon
                className={cn(
                  "w-4 h-4 shrink-0",
                  active ? activeIconColor[role] : "text-gray-400"
                )}
              />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Settings (non-admin only) */}
      {role !== "admin" && (
        <div className="border-t border-gray-100 px-3 py-3">
          <Link
            href="/dashboard/settings"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          >
            <Settings className="w-4 h-4 text-gray-400 shrink-0" />
            Settings
          </Link>
        </div>
      )}

      {/* User + Sign out */}
      <div className="border-t border-gray-100 px-4 py-4 flex items-center gap-3">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={name}
            className="w-8 h-8 rounded-full object-cover shrink-0"
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center shrink-0 text-teal-700 text-sm font-bold">
            {name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{name}</p>
          <p className="text-xs text-gray-400 truncate">{email}</p>
        </div>
        <button
          onClick={handleSignOut}
          disabled={signingOut}
          className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title="Sign out"
        >
          <LogOut className={cn("w-4 h-4", signingOut && "animate-spin")} />
        </button>
      </div>
    </aside>
  );
}
