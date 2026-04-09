import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DoctorDirectory from "@/components/dashboard/admin/DoctorDirectory";
import { getAllDoctors } from "../_actions";

export default async function AdminDoctorsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  if (session.user.role !== "admin") redirect("/dashboard");

  const doctors = await getAllDoctors();

  return (
    <>
      <DashboardHeader
        title="Doctor Directory"
        subtitle="Manage all registered doctors."
      />
      <DoctorDirectory doctors={doctors} />
    </>
  );
}
