import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { getAppointmentById } from "../../../_actions";
import VideoRoomClient from "./VideoRoomClient";

export default async function VideoRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const { id } = await params;
  const appointment = await getAppointmentById(id);

  if (!appointment) notFound();
  if (appointment.type !== "video") redirect(`/dashboard/patient/appointments/${id}`);

  return (
    <VideoRoomClient
      callId={id}
      userId={session.user.id}
      userName={session.user.name}
      userImage={session.user.image ?? undefined}
      doctorName={appointment.doctorName ?? "Doctor"}
    />
  );
}
