import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { supportTickets } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import Link from "next/link";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { LifeBuoy, Plus } from "lucide-react";

export const dynamic = "force-dynamic";

const priorityBadge: Record<string, { label: string; className: string }> = {
  low:    { label: "Low",    className: "bg-gray-100 text-gray-600" },
  medium: { label: "Medium", className: "bg-blue-100 text-blue-700" },
  high:   { label: "High",   className: "bg-orange-100 text-orange-700" },
  urgent: { label: "Urgent", className: "bg-red-100 text-red-700" },
};

const statusBadge: Record<string, { label: string; className: string }> = {
  open:        { label: "Open",        className: "bg-blue-100 text-blue-700" },
  in_progress: { label: "In Progress", className: "bg-yellow-100 text-yellow-700" },
  resolved:    { label: "Resolved",    className: "bg-green-100 text-green-700" },
  closed:      { label: "Closed",      className: "bg-gray-100 text-gray-500" },
};

const categoryLabels: Record<string, string> = {
  complaint:  "Complaint",
  report:     "Report",
  billing:    "Billing",
  technical:  "Technical",
  other:      "Other",
};

export default async function PatientSupportPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const tickets = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.submittedBy, session.user.id))
    .orderBy(desc(supportTickets.createdAt));

  return (
    <>
      <DashboardHeader
        title="Support"
        subtitle="Submit and track your support requests."
      />

      <div className="p-6 space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-teal-700">
            <LifeBuoy className="w-5 h-5" />
            <span className="font-semibold text-gray-800">
              {tickets.length} ticket{tickets.length !== 1 ? "s" : ""}
            </span>
          </div>
          <Link
            href="/dashboard/patient/support/new"
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Ticket
          </Link>
        </div>

        {/* Ticket list */}
        {tickets.length === 0 ? (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-16 flex flex-col items-center justify-center text-center">
            <LifeBuoy className="w-12 h-12 text-teal-200 mb-4" />
            <p className="text-gray-500 font-medium">No support tickets yet.</p>
            <p className="text-gray-400 text-sm mt-1">
              Need help? Submit a new ticket and our team will get back to you.
            </p>
            <Link
              href="/dashboard/patient/support/new"
              className="mt-5 inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Ticket
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {tickets.map((ticket) => {
              const priority = priorityBadge[ticket.priority] ?? priorityBadge.medium;
              const status   = statusBadge[ticket.status]     ?? statusBadge.open;
              const category = categoryLabels[ticket.category] ?? ticket.category;

              return (
                <Link
                  key={ticket.id}
                  href={`/dashboard/patient/support/${ticket.id}`}
                  className="block bg-white rounded-2xl shadow-sm border border-gray-100 px-5 py-4 hover:border-teal-200 hover:shadow-md transition-all group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      {/* Ticket number + subject */}
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-teal-600 font-semibold">
                          {ticket.ticketNumber}
                        </span>
                        <span className="text-sm font-semibold text-gray-900 truncate group-hover:text-teal-700 transition-colors">
                          {ticket.subject}
                        </span>
                      </div>

                      {/* Badges row */}
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600">
                          {category}
                        </span>
                        <span
                          className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full ${priority.className}`}
                        >
                          {priority.label}
                        </span>
                        <span
                          className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </div>
                    </div>

                    {/* Date */}
                    <div className="shrink-0 text-right">
                      <p className="text-xs text-gray-400">
                        {new Date(ticket.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
