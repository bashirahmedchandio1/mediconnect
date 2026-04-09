import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { getAppointmentById } from "../../_actions";
import AppointmentDetail from "@/components/appointments/AppointmentDetail";

export default async function AppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const { id } = await params;
  const appointment = await getAppointmentById(id);
  if (!appointment) notFound();

  return (
    <>
      <DashboardHeader
        title="Appointment Details"
        subtitle={`Appointment with ${appointment.doctorName ?? "Doctor"}`}
      />
      <AppointmentDetail appointment={appointment} />
    </>
  );
}
