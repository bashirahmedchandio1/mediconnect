import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import VerificationQueue from "@/components/dashboard/admin/VerificationQueue";
import { getAllVerifications } from "../_actions";

export default async function AdminVerificationsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  if (session.user.role !== "admin") redirect("/dashboard");

  const rows = await getAllVerifications();

  return (
    <>
      <DashboardHeader
        title="Doctor Verifications"
        subtitle="Review and approve doctor credential submissions."
      />
      <VerificationQueue rows={rows} />
    </>
  );
}
