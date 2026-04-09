import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { searchDoctors, getDoctorSpecialties } from "../_actions";
import FindDoctorClient from "./FindDoctorClient";

export default async function FindDoctorPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const [doctors, specialties] = await Promise.all([
    searchDoctors(),
    getDoctorSpecialties(),
  ]);

  return (
    <>
      <DashboardHeader
        title="Find a Doctor"
        subtitle="Search and book appointments with our doctors."
      />
      <FindDoctorClient doctors={doctors} specialties={specialties} />
    </>
  );
}
