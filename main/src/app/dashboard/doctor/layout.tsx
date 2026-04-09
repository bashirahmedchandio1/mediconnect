import { requireDoctor } from "@/lib/auth-guards";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { doctorProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";

const GATED_PATHS = [
  "/dashboard/doctor/appointments",
  "/dashboard/doctor/schedule",
  "/dashboard/doctor/patients",
  "/dashboard/doctor/consultations",
  "/dashboard/doctor/earnings",
];

export default async function DoctorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireDoctor();
  if (!session) redirect("/sign-in");

  // Check current path from headers to apply subscription gate
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") ?? "";

  const isGated = GATED_PATHS.some((p) => pathname.startsWith(p));

  if (isGated) {
    const [profile] = await db
      .select({ subscriptionStatus: doctorProfiles.subscriptionStatus })
      .from(doctorProfiles)
      .where(eq(doctorProfiles.userId, session.user.id))
      .limit(1);

    const status = profile?.subscriptionStatus;
    if (!status || status === "suspended" || status === "cancelled") {
      redirect("/dashboard/doctor/billing");
    }
  }

  return <>{children}</>;
}
