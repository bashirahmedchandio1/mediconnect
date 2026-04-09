import { getAllPatients } from "../_actions";
import PatientDirectory from "@/components/dashboard/admin/patients/PatientDirectory";

export const dynamic = "force-dynamic";

export default async function AdminPatientsPage() {
  const patients = await getAllPatients();

  return (
    <div className="w-full">
      <div className="mb-6 px-6 pt-6">
        <h1 className="text-2xl font-bold text-gray-900">Patients</h1>
        <p className="text-gray-500 text-sm mt-1">
          Directory of all registered patients on MediConnect.
        </p>
      </div>

      <PatientDirectory patients={patients} />
    </div>
  );
}
