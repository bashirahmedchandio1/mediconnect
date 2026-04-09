import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { getPatientHealthRecords } from "../_actions";
import HealthRecordsClient from "./HealthRecordsClient";

export default async function HealthRecordsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const records = await getPatientHealthRecords();

  return (
    <>
      <DashboardHeader
        title="Health Records"
        subtitle="View and manage your health documents."
      />
      <HealthRecordsClient records={records} />
    </>
  );
}
