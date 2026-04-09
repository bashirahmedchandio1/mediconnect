"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import {
  User,
  Mail,
  Shield,
  Download,
  Trash2,
  Bell,
  Lock,
  ChevronRight,
  AlertTriangle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportPatientData } from "../_actions";
import { signOut } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

interface ProfileClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
}

const fadeUp = (i: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, delay: i * 0.06 },
});

export default function ProfileClient({ user }: ProfileClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  function handleExport() {
    startTransition(async () => {
      const data = await exportPatientData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mediconnect-data-export-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      {/* Profile card */}
      <motion.div {...fadeUp(0)} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 text-2xl font-bold shrink-0 overflow-hidden">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.image} alt="" className="w-16 h-16 rounded-full object-cover" />
            ) : (
              user.name.charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">{user.name}</h2>
            <p className="text-sm text-gray-500">{user.email}</p>
            <span className="mt-1 inline-flex text-xs font-medium bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full">
              Patient
            </span>
          </div>
        </div>
      </motion.div>

      {/* Account info */}
      <motion.div {...fadeUp(1)} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900 text-sm">Account Information</h3>
        </div>
        <div className="divide-y divide-gray-50">
          {[
            { icon: User, label: "Full Name", value: user.name },
            { icon: Mail, label: "Email Address", value: user.email },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="px-5 py-4 flex items-center gap-4">
              <Icon className="w-4 h-4 text-gray-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-sm font-medium text-gray-900 truncate">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Privacy & Security */}
      <motion.div {...fadeUp(2)} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900 text-sm">Privacy & Security</h3>
        </div>
        <div className="divide-y divide-gray-50">
          {[
            { icon: Lock, label: "Change Password", action: () => {} },
            { icon: Bell, label: "Notification Preferences", action: () => {} },
            { icon: Shield, label: "Privacy Settings", action: () => {} },
          ].map(({ icon: Icon, label, action }) => (
            <button
              key={label}
              onClick={action}
              className="w-full px-5 py-4 flex items-center gap-4 hover:bg-gray-50 transition-colors text-left"
            >
              <Icon className="w-4 h-4 text-gray-400 shrink-0" />
              <span className="flex-1 text-sm font-medium text-gray-700">{label}</span>
              <ChevronRight className="w-4 h-4 text-gray-300" />
            </button>
          ))}
        </div>
      </motion.div>

      {/* Data & Account */}
      <motion.div {...fadeUp(3)} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900 text-sm">Data & Account</h3>
        </div>
        <div className="divide-y divide-gray-50">
          <button
            onClick={handleExport}
            disabled={isPending}
            className="w-full px-5 py-4 flex items-center gap-4 hover:bg-gray-50 transition-colors text-left"
          >
            <Download className="w-4 h-4 text-gray-400 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-700">Export My Data</p>
              <p className="text-xs text-gray-400">Download all your health data (HIPAA)</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300" />
          </button>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full px-5 py-4 flex items-center gap-4 hover:bg-red-50 transition-colors text-left"
          >
            <Trash2 className="w-4 h-4 text-red-400 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-600">Delete Account</p>
              <p className="text-xs text-gray-400">Permanently delete all your data</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300" />
          </button>
        </div>
      </motion.div>

      {/* Sign out */}
      <motion.div {...fadeUp(4)}>
        <Button
          onClick={handleSignOut}
          variant="outline"
          className="w-full border-gray-200 text-gray-600 hover:bg-gray-50"
        >
          Sign Out
        </Button>
      </motion.div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Delete Account</h3>
                <p className="text-sm text-gray-500 mt-1">
                  This action is permanent and cannot be undone. All your health records, appointments, and data will be deleted.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  // Account deletion would be implemented with a proper server action
                  setShowDeleteConfirm(false);
                }}
              >
                Delete Account
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
