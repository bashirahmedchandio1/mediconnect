import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { doctorProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import VerificationWizard from "@/components/dashboard/doctor/VerificationWizard";

export default async function DoctorVerifyPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const userType = (session.user as { userType?: string | null }).userType;
  if (userType !== "doctor") redirect("/dashboard");

  // Already verified doctors don't need this page
  const [profile] = await db
    .select({ verificationStatus: doctorProfiles.verificationStatus })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, session.user.id));

  if (profile?.verificationStatus === "verified") {
    redirect("/dashboard/doctor");
  }

  return (
    <>
      <DashboardHeader
        title="Verify Your Account"
        subtitle="Complete all three steps to start seeing patients on MediConnect."
      />
      <div className="p-6 max-w-2xl mx-auto">
        <VerificationWizard initialStatus={profile?.verificationStatus ?? "unverified"} />
      </div>
    </>
  );
}
