"use client";

import { useState, useEffect } from "react";
import { Search, Filter, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { TicketDetail } from "./TicketDetail";

export function AdminTicketQueue({ initialTickets }: { initialTickets: any[] }) {
  const [tickets, setTickets] = useState<any[]>(initialTickets);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  useEffect(() => {
    fetchTickets();
  }, [filter]);

  async function fetchTickets() {
    setLoading(true);
    try {
      const url = filter === "all" ? "/api/admin/support/tickets" : `/api/admin/support/tickets?status=${filter}`;
      const res = await fetch(url);
      if (res.ok) {
        setTickets(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  const filtered = tickets.filter(t => 
    t.ticketNumber.toLowerCase().includes(search.toLowerCase()) || 
    t.subject.toLowerCase().includes(search.toLowerCase()) ||
    t.submittedByName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1.5 flex-wrap">
          {["all", "open", "resolved"].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors capitalize",
                filter === tab ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            type="search"
            placeholder="Search tickets, subject, user..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 w-64"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-gray-400">Loading tickets...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-400">No tickets found.</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-5 py-3 font-medium">Ticket #</th>
                <th className="px-5 py-3 font-medium">Subject</th>
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((t) => (
                <tr 
                  key={t.id} 
                  onClick={() => setSelectedTicketId(t.id)}
                  className="hover:bg-gray-50/50 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-4 font-mono text-xs text-gray-600">{t.ticketNumber}</td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-gray-900 line-clamp-1">{t.subject}</p>
                    <span className="text-xs text-gray-500 uppercase">{t.category}</span>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-gray-900">{t.submittedByName}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide uppercase",
                      t.status === 'open' ? "bg-amber-100 text-amber-700" :
                      t.status === 'resolved' ? "bg-green-100 text-green-700" :
                      "bg-gray-100 text-gray-700"
                    )}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-gray-500">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedTicketId && (
        <TicketDetail ticketId={selectedTicketId} onClose={() => { setSelectedTicketId(null); fetchTickets(); }} />
      )}
    </div>
  );
}
