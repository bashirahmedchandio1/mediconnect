"use client";

import { useState, useEffect, useRef, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Send,
  Loader2,
  MessageSquare,
  User,
  Headphones,
} from "lucide-react";

interface TicketMessage {
  id: string;
  authorId: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  authorName?: string;
}

interface TicketData {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  createdAt: string;
  resolvedAt?: string | null;
  resolution?: string | null;
  submittedByName?: string;
  assignedToName?: string;
  messages: TicketMessage[];
  currentUserId: string;
}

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

export default function DoctorTicketDetailPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = use(params);

  const [ticket, setTicket]         = useState<TicketData | null>(null);
  const [loading, setLoading]       = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [reply, setReply]           = useState("");
  const [sending, setSending]       = useState(false);
  const [sendError, setSendError]   = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadTicket() {
    try {
      setFetchError(null);
      const res = await fetch(`/api/support/tickets/${ticketId}`);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.error ?? "Failed to load ticket.");
      }
      const data = await res.json();
      setTicket(data);
    } catch (err: unknown) {
      setFetchError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [ticket?.messages?.length]);

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return;
    setSendError(null);
    setSending(true);
    try {
      const res = await fetch(`/api/support/tickets/${ticketId}/messages`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ content: reply.trim() }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.error ?? "Failed to send reply.");
      }
      setReply("");
      await loadTicket();
    } catch (err: unknown) {
      setSendError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (fetchError || !ticket) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-10 text-center">
          <p className="text-red-600 font-medium">{fetchError ?? "Ticket not found."}</p>
          <Link
            href="/dashboard/doctor/support"
            className="mt-4 inline-flex items-center gap-2 text-blue-600 hover:underline text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to My Tickets
          </Link>
        </div>
      </div>
    );
  }

  const priority = priorityBadge[ticket.priority] ?? priorityBadge.medium;
  const status   = statusBadge[ticket.status]     ?? statusBadge.open;
  const category = categoryLabels[ticket.category] ?? ticket.category;
  const visibleMessages = ticket.messages.filter((m) => !m.isInternal);
  const isClosed = ticket.status === "closed" || ticket.status === "resolved";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-gray-100 px-6 py-4 flex items-center gap-3">
        <Link
          href="/dashboard/doctor/support"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Tickets
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-mono text-blue-600 font-semibold">
          {ticket.ticketNumber}
        </span>
      </div>

      <div className="p-6 max-w-3xl mx-auto space-y-5">
        {/* Ticket header card */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-mono text-blue-600 font-semibold mb-1">
                {ticket.ticketNumber}
              </p>
              <h1 className="text-xl font-bold text-gray-900">{ticket.subject}</h1>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <span
                className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full ${status.className}`}
              >
                {status.label}
              </span>
              <span
                className={`inline-flex items-center text-xs font-medium px-2.5 py-0.5 rounded-full ${priority.className}`}
              >
                {priority.label}
              </span>
            </div>
          </div>

          {/* Meta row */}
          <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-gray-500">
            <span>
              <span className="font-medium text-gray-700">Category:</span> {category}
            </span>
            <span>
              <span className="font-medium text-gray-700">Opened:</span>{" "}
              {new Date(ticket.createdAt).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            {ticket.assignedToName && (
              <span>
                <span className="font-medium text-gray-700">Assigned to:</span>{" "}
                {ticket.assignedToName}
              </span>
            )}
          </div>

          {/* Description */}
          <div className="mt-5 pt-5 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Description
            </p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
              {ticket.description}
            </p>
          </div>
        </div>

        {/* Message thread */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-5">
            <MessageSquare className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-gray-800">
              Message Thread
              {visibleMessages.length > 0 && (
                <span className="ml-1.5 text-gray-400 font-normal">
                  ({visibleMessages.length})
                </span>
              )}
            </h2>
          </div>

          {visibleMessages.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">
              No messages yet. Send a reply below to start the conversation.
            </p>
          ) : (
            <div className="space-y-4">
              {visibleMessages.map((msg) => {
                const isMe = msg.authorId === ticket.currentUserId;
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isMe ? "flex-row-reverse" : "flex-row"}`}
                  >
                    {/* Avatar */}
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        isMe
                          ? "bg-blue-100 text-blue-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {isMe ? (
                        <User className="w-4 h-4" />
                      ) : (
                        <Headphones className="w-4 h-4" />
                      )}
                    </div>

                    {/* Bubble */}
                    <div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-gray-600">
                          {isMe ? "You" : (msg.authorName ?? "Support Team")}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(msg.createdAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <div
                        className={`px-4 py-2.5 rounded-2xl text-sm text-gray-800 leading-relaxed whitespace-pre-wrap ${
                          isMe
                            ? "bg-blue-50 border border-blue-100 rounded-tr-sm"
                            : "bg-gray-50 border border-gray-100 rounded-tl-sm"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}

          {/* Resolution note */}
          {isClosed && ticket.resolution && (
            <div className="mt-5 pt-5 border-t border-gray-100">
              <p className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-2">
                Resolution
              </p>
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {ticket.resolution}
              </p>
              {ticket.resolvedAt && (
                <p className="text-xs text-gray-400 mt-1.5">
                  Resolved on{" "}
                  {new Date(ticket.resolvedAt).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              )}
            </div>
          )}

          {/* Reply form */}
          {!isClosed ? (
            <form onSubmit={handleSendReply} className="mt-5 pt-5 border-t border-gray-100">
              {sendError && (
                <div className="mb-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-2.5">
                  {sendError}
                </div>
              )}
              <div className="flex gap-3 items-end">
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write a reply…"
                  rows={3}
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none"
                />
                <button
                  type="submit"
                  disabled={sending || !reply.trim()}
                  className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors shrink-0"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {sending ? "Sending…" : "Send Reply"}
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-5 pt-5 border-t border-gray-100 text-sm text-gray-400 text-center">
              This ticket is {ticket.status}. You cannot add new replies.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
