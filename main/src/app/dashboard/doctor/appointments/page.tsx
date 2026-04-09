import { getDoctorAppointments } from "@/app/dashboard/doctor/_actions";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import AppointmentQueue from "@/components/dashboard/doctor/AppointmentQueue";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Appointments | MediConnect",
  description: "Manage your patient appointments and consultation history.",
};

export default async function DoctorAppointmentsPage() {
  const appointments = await getDoctorAppointments();

  return (
    <div className="w-full h-full overflow-y-auto pb-20">
      <DashboardHeader 
        title="Appointments"
        subtitle="View and manage your consultation request queue."
      />
      
      <div className="p-6">
        <AppointmentQueue initialAppointments={appointments} />
      </div>
    </div>
  );
}
