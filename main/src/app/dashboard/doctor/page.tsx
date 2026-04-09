import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { doctorProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DoctorDashboard from "@/components/dashboard/doctor/DoctorDashboard";
import VerificationGate from "@/components/dashboard/doctor/VerificationGate";
import { getDoctorDashboardData } from "./_actions";

export default async function DoctorDashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/sign-in");

  const userType = (session.user as { userType?: string | null }).userType;
  const role = session.user.role as string | undefined;

  if (userType !== "doctor" && role !== "admin") redirect("/dashboard/patient");

  const name = session.user.name || "Doctor";

  // Admins bypass verification — show dashboard with mock data
  if (role === "admin") {
    return (
      <>
        <DashboardHeader
          title="Doctor Dashboard"
          subtitle="Manage your patients, schedule, and consultations."
        />
        <DoctorDashboard name={name} />
      </>
    );
  }

  // Fetch doctor profile to check verification status
  const [profile] = await db
    .select({
      verificationStatus: doctorProfiles.verificationStatus,
      rejectionReason: doctorProfiles.rejectionReason,
    })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, session.user.id));

  const verificationStatus = profile?.verificationStatus ?? "unverified";

  // Show verification gate for unverified doctors
  if (verificationStatus !== "verified") {
    return (
      <>
        <DashboardHeader
          title="Doctor Dashboard"
          subtitle="Complete verification to access your full dashboard."
        />
        <VerificationGate
          verificationStatus={
            verificationStatus as
              | "unverified"
              | "documents_submitted"
              | "under_review"
              | "verified"
              | "rejected"
          }
          rejectionReason={profile?.rejectionReason}
          doctorName={name}
        />
      </>
    );
  }

  // Verified doctor — fetch real dashboard data
  const data = await getDoctorDashboardData();

  return (
    <>
      <DashboardHeader
        title="Doctor Dashboard"
        subtitle="Manage your patients, schedule, and consultations."
      />
      <DoctorDashboard name={name} data={data} />
    </>
  );
}
