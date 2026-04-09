import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import AdminDashboard from "@/components/dashboard/admin/AdminDashboard";

export default async function AdminDashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/sign-in");
  if (session.user.role !== "admin") redirect("/dashboard");

  const allUsers = await db.select().from(user);

  return (
    <>
      <DashboardHeader
        title="Admin Panel"
        subtitle="Manage users, roles, and platform settings."
      />
      <AdminDashboard users={allUsers} currentUserId={session.user.id} />
    </>
  );
}
