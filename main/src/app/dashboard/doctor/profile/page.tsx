import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DoctorProfileClient from "./DoctorProfileClient";

export default async function DoctorProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  return (
    <>
      <DashboardHeader
        title="Profile & Settings"
        subtitle="Manage your account and preferences."
      />
      <DoctorProfileClient
        user={{
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          image: session.user.image ?? null,
        }}
      />
    </>
  );
}
