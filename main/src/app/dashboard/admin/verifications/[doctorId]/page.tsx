import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import VerificationReview from "@/components/dashboard/admin/VerificationReview";
import { getDoctorVerificationDetail } from "../../_actions";

interface Props {
  params: Promise<{ doctorId: string }>;
}

export default async function AdminVerificationDetailPage({ params }: Props) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  if (session.user.role !== "admin") redirect("/dashboard");

  const { doctorId } = await params;
  const { profile, documents } = await getDoctorVerificationDetail(doctorId);

  if (!profile) notFound();

  return (
    <>
      <DashboardHeader
        title={`Review: Dr. ${profile.name ?? doctorId}`}
        subtitle="Verify credentials and take action on this application."
      />
      <VerificationReview profile={profile} documents={documents} />
    </>
  );
}
