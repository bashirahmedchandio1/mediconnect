import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { getDoctorConsultations } from "../_actions";
import DoctorConsultationsClient from "./DoctorConsultationsClient";

export default async function DoctorConsultationsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const consultations = await getDoctorConsultations();

  return (
    <>
      <DashboardHeader
        title="Consultations"
        subtitle="View your consultation history with patients."
      />
      <DoctorConsultationsClient consultations={consultations} />
    </>
  );
}
