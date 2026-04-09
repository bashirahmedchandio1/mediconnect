"use client";

import { useState, useEffect } from "react";
import { X, Send, Lock, MessageSquare, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function TicketDetail({ ticketId, onClose, inline }: { ticketId: string; onClose: () => void; inline?: boolean }) {
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  async function fetchTicket() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/support/tickets/${ticketId}`);
      if (res.ok) setTicket(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTicket();
  }, [ticketId]);

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return;

    await fetch(`/api/admin/support/tickets/${ticketId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: reply, isInternal }),
    });
    
    setReply("");
    setIsInternal(false);
    fetchTicket();
  }

  async function handleStatusChange(status: string) {
    await fetch(`/api/admin/support/tickets/${ticketId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchTicket();
  }

  if (loading || !ticket) {
    return (
      <div className={inline ? "flex items-center justify-center h-64" : "fixed inset-y-0 right-0 w-[500px] max-w-full bg-white shadow-xl z-50 flex items-center justify-center"}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (inline) {
    return (
      <div className="flex flex-col h-full max-w-3xl mx-auto px-6 pb-10">
        <div className="flex items-center justify-between py-5 border-b border-gray-100">
          <div>
            <h2 className="font-semibold text-lg flex items-center gap-2">
              {ticket.ticketNumber}
              <span className={cn(
                "px-2 py-0.5 text-xs rounded-full font-medium uppercase",
                ticket.status === "open" ? "bg-blue-100 text-blue-700" :
                ticket.status === "resolved" ? "bg-green-100 text-green-700" :
                "bg-gray-100 text-gray-700"
              )}>
                {ticket.status}
              </span>
            </h2>
            <p className="text-sm text-gray-500 mt-1">{ticket.subject}</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-5 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-gray-100">
            <div className="flex justify-between items-start mb-2">
              <span className="font-medium text-sm text-gray-900">{ticket.submittedByName} ({ticket.submittedByRole})</span>
              <span className="text-xs text-gray-400">{new Date(ticket.createdAt).toLocaleString()}</span>
            </div>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{ticket.description}</p>
          </div>
          {[...ticket.messages].reverse().map((msg: any) => (
            <div key={msg.id} className={cn("p-4 rounded-2xl border", msg.isInternal ? "bg-amber-50 border-amber-100" : "bg-white border-gray-100")}>
              <div className="flex justify-between items-start mb-2">
                <span className="font-medium text-sm text-gray-900 flex items-center gap-1.5">
                  {msg.authorName} {msg.isInternal && <Lock className="w-3 h-3 text-amber-500" />}
                </span>
                <span className="text-xs text-gray-400">{new Date(msg.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{msg.content}</p>
            </div>
          ))}
        </div>
        <div className="py-5 bg-white border-t border-gray-100">
          <div className="flex gap-2 mb-3">
            <button onClick={() => handleStatusChange("open")} className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${ticket.status === "open" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}>Open</button>
            <button onClick={() => handleStatusChange("resolved")} className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${ticket.status === "resolved" ? "bg-green-600 text-white" : "bg-gray-100 text-gray-600"}`}>Resolved</button>
          </div>
          <form onSubmit={handleReply} className="relative">
            <textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a reply..." className={cn("w-full border rounded-xl p-3 pr-12 text-sm outline-none resize-none min-h-[100px]", isInternal ? "bg-amber-50 border-amber-200 focus:ring-amber-400" : "bg-white border-gray-200 focus:ring-blue-400 focus:border-blue-400")} />
            <div className="absolute bottom-3 left-3 flex items-center">
              <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
                <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} className="rounded text-amber-500 focus:ring-amber-500" />
                <Lock className="w-3 h-3" /> Internal Note
              </label>
            </div>
            <button type="submit" disabled={!reply.trim()} className="absolute bottom-3 right-3 p-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-300"><Send className="w-4 h-4" /></button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 w-[500px] max-w-full bg-white shadow-xl z-50 flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="font-semibold text-lg flex items-center gap-2">
              {ticket.ticketNumber}
              <span className={cn(
                "px-2 py-0.5 text-xs rounded-full font-medium uppercase",
                ticket.status === "open" ? "bg-blue-100 text-blue-700" :
                ticket.status === "resolved" ? "bg-green-100 text-green-700" :
                "bg-gray-100 text-gray-700"
              )}>
                {ticket.status}
              </span>
            </h2>
            <p className="text-sm text-gray-500 mt-1">{ticket.subject}</p>
          </div>
          <button onClick={onClose} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-gray-50 p-5 space-y-4">
          {/* Original Request Details */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100">
            <div className="flex justify-between items-start mb-2">
              <span className="font-medium text-sm text-gray-900">{ticket.submittedByName} ({ticket.submittedByRole})</span>
              <span className="text-xs text-gray-400">{new Date(ticket.createdAt).toLocaleString()}</span>
            </div>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{ticket.description}</p>
          </div>

          {/* Messages */}
          {[...ticket.messages].reverse().map((msg: any) => (
            <div key={msg.id} className={cn(
              "p-4 rounded-2xl border",
              msg.isInternal ? "bg-amber-50 border-amber-100" : "bg-white border-gray-100"
            )}>
              <div className="flex justify-between items-start mb-2">
                <span className="font-medium text-sm text-gray-900 flex items-center gap-1.5">
                  {msg.authorName} {msg.isInternal && <Lock className="w-3 h-3 text-amber-500" />}
                </span>
                <span className="text-xs text-gray-400">{new Date(msg.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{msg.content}</p>
            </div>
          ))}
        </div>

        {/* Reply Area */}
        <div className="p-5 bg-white border-t border-gray-100 shrink-0">
          <div className="flex gap-2 mb-3">
            <button 
              onClick={() => handleStatusChange("open")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${ticket.status === "open" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}
            >
              Open
            </button>
            <button 
              onClick={() => handleStatusChange("resolved")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${ticket.status === "resolved" ? "bg-green-600 text-white" : "bg-gray-100 text-gray-600"}`}
            >
              Resolved
            </button>
          </div>
          
          <form onSubmit={handleReply} className="relative">
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Write a reply..."
              className={cn(
                "w-full border rounded-xl p-3 pr-12 text-sm outline-none resize-none min-h-[100px]",
                isInternal ? "bg-amber-50 border-amber-200 focus:ring-amber-400" : "bg-white border-gray-200 focus:ring-blue-400 focus:border-blue-400"
              )}
            />
            
            <div className="absolute bottom-3 left-3 flex items-center">
              <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
                <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} className="rounded text-amber-500 focus:ring-amber-500" />
                <Lock className="w-3 h-3" /> Internal Note
              </label>
            </div>

            <button type="submit" disabled={!reply.trim()} className="absolute bottom-3 right-3 p-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-300">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
