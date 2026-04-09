import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { setUserRole } from "./_actions";
import { Stethoscope, User } from "lucide-react";

export default async function OnboardingPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/sign-in");

  // If the user already has a userType, skip onboarding
  const userType = (session.user as { userType?: string | null }).userType;
  if (userType === "doctor") redirect("/dashboard/doctor");
  if (userType === "patient") redirect("/dashboard/patient");

  const firstName = session.user.name.split(" ")[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-blue-50 flex items-center justify-center px-4">
      <div className="w-full max-w-xl">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="w-14 h-14 bg-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Stethoscope className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome to MediConnect
          </h1>
          <p className="text-gray-500">
            Hi {firstName} — tell us how you&apos;ll use MediConnect so we can
            personalise your experience.
          </p>
        </div>

        {/* Role cards */}
        <div className="grid sm:grid-cols-2 gap-4">
          {/* Patient card */}
          <form
            action={async () => {
              "use server";
              await setUserRole("patient");
            }}
          >
            <button
              type="submit"
              className="group w-full text-left bg-white border-2 border-gray-100 hover:border-teal-400 rounded-2xl p-6 transition-all duration-200 hover:shadow-lg hover:shadow-teal-50 cursor-pointer"
            >
              <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center mb-4 group-hover:bg-teal-100 transition-colors">
                <User className="w-6 h-6 text-teal-600" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 mb-1">
                I&apos;m a Patient
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                I want to find doctors, book consultations, and manage my health
                records.
              </p>
              <span className="mt-4 inline-flex items-center text-sm font-semibold text-teal-600 group-hover:gap-2 transition-all">
                Continue as Patient →
              </span>
            </button>
          </form>

          {/* Doctor card */}
          <form
            action={async () => {
              "use server";
              await setUserRole("doctor");
            }}
          >
            <button
              type="submit"
              className="group w-full text-left bg-white border-2 border-gray-100 hover:border-blue-400 rounded-2xl p-6 transition-all duration-200 hover:shadow-lg hover:shadow-blue-50 cursor-pointer"
            >
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors">
                <Stethoscope className="w-6 h-6 text-blue-600" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 mb-1">
                I&apos;m a Doctor
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                I want to manage my schedule, see patients online, and issue
                digital prescriptions.
              </p>
              <span className="mt-4 inline-flex items-center text-sm font-semibold text-blue-600 group-hover:gap-2 transition-all">
                Continue as Doctor →
              </span>
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-8">
          You can update your role later in account settings.
        </p>
      </div>
    </div>
  );
}
