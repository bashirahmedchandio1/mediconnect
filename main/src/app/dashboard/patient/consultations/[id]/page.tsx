import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { getConsultationById } from "../../_actions";
import ConsultationDetail from "./ConsultationDetail";

export default async function ConsultationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const { id } = await params;
  const consultation = await getConsultationById(id);
  if (!consultation) notFound();

  return (
    <>
      <DashboardHeader
        title="Consultation Summary"
        subtitle={`Consultation with ${consultation.doctorName ?? "Doctor"}`}
      />
      <ConsultationDetail consultation={consultation} />
    </>
  );
}
