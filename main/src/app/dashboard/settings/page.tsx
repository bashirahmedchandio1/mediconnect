import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { Bell, Moon, Globe } from "lucide-react";

export default async function SettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const userType = (session.user as { userType?: string | null }).userType;
  const profileHref = userType === "doctor" ? "/dashboard/doctor/profile" : "/dashboard/patient/profile";

  return (
    <>
      <DashboardHeader title="Settings" subtitle="Manage your notification and display preferences." />
      <div className="p-6 max-w-2xl space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Notifications</h2>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-3 text-sm text-gray-700">
              <Bell className="w-4 h-4 text-gray-400" />
              Email notifications
            </span>
            <input type="checkbox" defaultChecked className="w-4 h-4 accent-teal-500" />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-3 text-sm text-gray-700">
              <Bell className="w-4 h-4 text-gray-400" />
              Appointment reminders
            </span>
            <input type="checkbox" defaultChecked className="w-4 h-4 accent-teal-500" />
          </label>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Display</h2>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-3 text-sm text-gray-700">
              <Moon className="w-4 h-4 text-gray-400" />
              Dark mode
            </span>
            <input type="checkbox" className="w-4 h-4 accent-teal-500" />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-3 text-sm text-gray-700">
              <Globe className="w-4 h-4 text-gray-400" />
              Language: English
            </span>
          </label>
        </div>

        <p className="text-xs text-gray-400 text-center">
          To update your name, email or password, visit your{" "}
          <a href={profileHref} className="text-teal-600 underline">Profile page</a>.
        </p>
      </div>
    </>
  );
}
