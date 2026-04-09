import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import MessagesClient from "@/app/dashboard/patient/messages/MessagesClient";

export default async function DoctorMessagesPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const apiKey = process.env.GET_STREAM_API_KEY ?? "";

  return (
    <>
      <DashboardHeader
        title="Messages"
        subtitle="Secure messaging with your patients."
      />
      <MessagesClient apiKey={apiKey} userId={session.user.id} userName={session.user.name} userImage={session.user.image} />
    </>
  );
}
