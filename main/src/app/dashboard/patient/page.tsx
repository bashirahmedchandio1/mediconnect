import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import PatientDashboard from "@/components/dashboard/patient/PatientDashboard";
import { getPatientOverview } from "./_actions";

export default async function PatientDashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/sign-in");

  const userType = (session.user as { userType?: string | null }).userType;
  const role = session.user.role as string | undefined;

  // Only patients and admins can access this page
  if (userType !== "patient" && role !== "admin") redirect("/dashboard/doctor");

  const name = session.user.name || "Patient";
  const data = await getPatientOverview();

  return (
    <>
      <DashboardHeader
        title="Patient Dashboard"
        subtitle="Manage your health, appointments, and care."
      />
      <PatientDashboard
        name={name}
        stats={data.stats}
        recentAppointments={data.recentAppointments}
        recentPrescriptions={data.recentPrescriptions}
        suggestedDoctors={data.suggestedDoctors}
        insights={data.insights}
      />
    </>
  );
}
