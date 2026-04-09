import { getDoctorPatients } from "@/app/dashboard/doctor/_actions";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import PatientList from "@/components/dashboard/doctor/PatientList";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Patients | MediConnect",
  description: "View and manage your patient records.",
};

export default async function DoctorPatientsPage() {
  const patients = await getDoctorPatients();

  return (
    <div className="w-full h-full overflow-y-auto pb-20">
      <DashboardHeader 
        title="Patient Directory"
        subtitle="Manage your patient relationships and consultation history."
      />
      
      <div className="p-6">
        <PatientList initialPatients={patients} />
      </div>
    </div>
  );
}
