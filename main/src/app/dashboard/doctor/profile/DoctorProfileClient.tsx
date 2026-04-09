"use client";

import { useState, useTransition } from "react";
import { User, Mail, Shield, Lock } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

interface DoctorProfileClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
}

export default function DoctorProfileClient({ user }: DoctorProfileClientProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  function handleSignOut() {
    startTransition(async () => {
      await signOut();
      router.push("/");
    });
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Avatar + name */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-2xl font-bold shrink-0">
          {user.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-xl font-bold text-gray-900">{user.name}</p>
          <p className="text-sm text-gray-500">{user.email}</p>
          <span className="mt-1 inline-block text-xs font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">Doctor</span>
        </div>
      </div>

      {/* Account Info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Account Information</h2>
        <div className="flex items-center gap-3 text-sm text-gray-700">
          <User className="w-4 h-4 text-gray-400" />
          <div>
            <p className="text-xs text-gray-400">Full Name</p>
            <p className="font-medium">{user.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-700">
          <Mail className="w-4 h-4 text-gray-400" />
          <div>
            <p className="text-xs text-gray-400">Email Address</p>
            <p className="font-medium">{user.email}</p>
          </div>
        </div>
      </div>

      {/* Privacy & Security */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Privacy &amp; Security</h2>
        <button
          onClick={() => setShowPasswordForm(!showPasswordForm)}
          className="flex items-center justify-between w-full text-sm text-gray-700 hover:text-gray-900 py-2"
        >
          <span className="flex items-center gap-3">
            <Lock className="w-4 h-4 text-gray-400" />
            Change Password
          </span>
          <Shield className="w-4 h-4 text-gray-400" />
        </button>

        <button
          onClick={handleSignOut}
          className="w-full mt-2 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
