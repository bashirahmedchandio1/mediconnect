"use client";

import { useRouter } from "next/navigation";
import { TicketDetail } from "@/components/dashboard/admin/support/TicketDetail";
import { use } from "react";

export default function AdminSupportTicketPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = use(params);
  const router = useRouter();

  return (
    <div className="w-full h-full relative">
      <TicketDetail
        ticketId={ticketId}
        onClose={() => router.push("/dashboard/admin/support")}
        inline
      />
    </div>
  );
}
