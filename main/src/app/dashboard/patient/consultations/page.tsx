import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { getPatientConsultations } from "../_actions";
import ConsultationsClient from "./ConsultationsClient";

export default async function ConsultationsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const consultations = await getPatientConsultations();

  return (
    <>
      <DashboardHeader
        title="Consultations"
        subtitle="View your past consultation history."
      />
      <ConsultationsClient consultations={consultations} />
    </>
  );
}
