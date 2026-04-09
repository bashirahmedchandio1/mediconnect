import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { getPatientAppointments } from "../_actions";
import AppointmentsPageClient from "./AppointmentsPageClient";

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const params = await searchParams;
  const paymentStatus =
    params.payment === "success"
      ? "success"
      : params.payment === "cancelled"
      ? "cancelled"
      : null;

  const allAppointments = await getPatientAppointments();

  return (
    <>
      <DashboardHeader
        title="Appointments"
        subtitle="View and manage your appointments."
      />
      <AppointmentsPageClient
        appointments={allAppointments}
        paymentStatus={paymentStatus}
      />
    </>
  );
}
