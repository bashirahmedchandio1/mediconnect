import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function DashboardRootPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/sign-in");

  const userType = (session.user as { userType?: string | null }).userType;
  const role = session.user.role as string | undefined;

  if (role === "admin") redirect("/dashboard/admin");
  if (userType === "doctor") redirect("/dashboard/doctor");
  if (userType === "patient") redirect("/dashboard/patient");

  redirect("/onboarding");
}
