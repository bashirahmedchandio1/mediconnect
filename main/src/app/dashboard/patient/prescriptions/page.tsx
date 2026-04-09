import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { getPatientPrescriptions } from "../_actions";
import PrescriptionsClient from "./PrescriptionsClient";

export default async function PrescriptionsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const prescriptions = await getPatientPrescriptions();

  return (
    <>
      <DashboardHeader
        title="Prescriptions"
        subtitle="View and manage your prescriptions."
      />
      <PrescriptionsClient prescriptions={prescriptions} />
    </>
  );
}
