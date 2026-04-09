import { getDoctorProfile } from "@/app/dashboard/doctor/_actions";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import WeeklyAvailabilityGrid from "@/components/dashboard/doctor/WeeklyAvailabilityGrid";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Schedule | MediConnect",
  description: "Manage your weekly consultation hours.",
};

export default async function DoctorSchedulePage() {
  const profile = await getDoctorProfile();

  // Cast availabilityJson to correct type if it exists
  const initialAvailability = profile?.availabilityJson as Record<string, { start: string; end: string }[]> | null;

  return (
    <div className="w-full h-full overflow-y-auto">
      <DashboardHeader 
        title="Consultation Schedule"
        subtitle="Manage your recurring weekly availability and vacation blocks."
      />
      
      <div className="p-6 max-w-4xl mx-auto pb-20">
        <WeeklyAvailabilityGrid initialAvailability={initialAvailability} />
      </div>
    </div>
  );
}
