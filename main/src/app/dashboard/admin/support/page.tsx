import { AdminTicketQueue } from "@/components/dashboard/admin/support/AdminTicketQueue";
import { getSupportTickets } from "@/app/dashboard/admin/_actions";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  const tickets = await getSupportTickets();

  return (
    <div className="w-full h-full overflow-y-auto">
      <div className="px-6 pt-6 mb-2">
        <h1 className="text-2xl font-bold text-gray-900">Support Desk</h1>
        <p className="text-gray-500 text-sm mt-1">
          Manage user complaints, requests, and platform support tickets.
        </p>
      </div>

      <AdminTicketQueue initialTickets={tickets} />
    </div>
  );
}
