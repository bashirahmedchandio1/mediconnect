import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Sidebar from "@/components/dashboard/Sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/sign-in");

  const userType = (session.user as { userType?: string | null }).userType as
    | "doctor"
    | "patient"
    | null
    | undefined;
  const role = session.user.role as string | undefined; // "admin" | "user"

  if (!userType && role !== "admin") redirect("/onboarding");

  const displayRole: "doctor" | "patient" | "admin" =
    role === "admin" ? "admin" : (userType as "doctor" | "patient");

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar
        role={displayRole}
        name={session.user.name}
        email={session.user.email}
        avatarUrl={session.user.image ?? null}
      />
      <div className="flex-1 flex flex-col overflow-y-auto">{children}</div>
    </div>
  );
}
