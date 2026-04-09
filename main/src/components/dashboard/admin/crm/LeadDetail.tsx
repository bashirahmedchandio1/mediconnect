"use client";

import { useState, useEffect } from "react";
import { X, Building, Mail, Phone, Clock, User as UserIcon, Calendar, ArrowRight } from "lucide-react";

export function LeadDetail({ leadId, onClose, inline }: { leadId: string; onClose: () => void; inline?: boolean }) {
  const [lead, setLead] = useState<any>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [newNote, setNewNote] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeadData();
  }, [leadId]);

  async function fetchLeadData() {
    setLoading(true);
    try {
      const [leadRes, notesRes] = await Promise.all([
        fetch(`/api/admin/crm/leads/${leadId}`),
        fetch(`/api/admin/crm/notes?entityType=lead&entityId=${leadId}`)
      ]);
      setLead(await leadRes.json());
      setNotes(await notesRes.json());
    } finally {
      setLoading(false);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!newNote.trim()) return;

    await fetch("/api/admin/crm/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType: "lead", entityId: leadId, content: newNote }),
    });
    setNewNote("");
    fetchLeadData(); // Refresh notes
  }

  if (loading || !lead) {
    return (
      <>
        {!inline && <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />}
        <div className={inline ? "flex items-center justify-center h-64" : "fixed inset-y-0 right-0 w-[480px] max-w-full bg-white shadow-xl z-50 flex items-center justify-center"}>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      </>
    );
  }

  if (inline) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100">
        <div className="p-6 bg-gray-50 border-b border-gray-100 rounded-t-2xl">
          <h3 className="text-2xl font-bold text-gray-900 mb-1">{lead.company || lead.name}</h3>
          {lead.company && <p className="text-gray-500 font-medium text-sm flex items-center gap-1.5"><UserIcon className="w-3.5 h-3.5" /> Point of Contact: {lead.name}</p>}
          <div className="mt-4 flex items-center gap-3">
            <span className="px-2.5 py-1 bg-yellow-100 text-yellow-700 text-xs font-semibold rounded-full uppercase tracking-wide">Status: {lead.status}</span>
            <span className="px-2.5 py-1 bg-gray-200 text-gray-700 text-xs font-semibold rounded-full uppercase tracking-wide">Source: {lead.source}</span>
          </div>
        </div>
        <div className="p-6 space-y-4 border-b border-gray-100">
          <h4 className="font-semibold text-sm text-gray-900 uppercase tracking-wide">Contact Information</h4>
          <div className="grid grid-cols-1 gap-3">
            <div className="flex items-center gap-3 text-sm"><Mail className="w-4 h-4 text-gray-400" /><span className="text-gray-600">{lead.email || "No email provided"}</span></div>
            <div className="flex items-center gap-3 text-sm"><Phone className="w-4 h-4 text-gray-400" /><span className="text-gray-600">{lead.phone || "No phone provided"}</span></div>
            <div className="flex items-center gap-3 text-sm"><Building className="w-4 h-4 text-gray-400" /><span className="text-gray-600">{lead.company || "No company provided"}</span></div>
            <div className="flex items-center gap-3 text-sm"><Calendar className="w-4 h-4 text-gray-400" /><span className="text-gray-600">Created: {new Date(lead.createdAt).toLocaleDateString()}</span></div>
          </div>
        </div>
        <div className="p-6">
          <h4 className="font-semibold text-sm text-gray-900 uppercase tracking-wide mb-4">Activity & Notes</h4>
          <form onSubmit={handleAddNote} className="mb-6 relative">
            <textarea value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Log a call, meeting, or internal note..." className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none resize-none" rows={3} />
            <button type="submit" disabled={!newNote.trim()} className="absolute bottom-3 right-3 bg-blue-600 text-white rounded-lg p-2 disabled:bg-gray-300 hover:bg-blue-700 transition-colors"><ArrowRight className="w-4 h-4" /></button>
          </form>
          <div className="space-y-4">
            {notes.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4 border border-dashed rounded-lg">No notes recorded yet</p>
            ) : (
              notes.map((note) => (
                <div key={note.id} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0"><span className="text-xs font-bold text-blue-700">{note.authorName?.[0] || "?"}</span></div>
                  <div className="flex-1 bg-gray-50 rounded-xl p-3 rounded-tl-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-medium text-gray-900">{note.authorName}</span>
                      <span className="text-[10px] text-gray-400 flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(note.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{note.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 w-[480px] max-w-full bg-white shadow-xl z-50 flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="font-semibold text-lg">Lead Details</h2>
          <button onClick={onClose} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Header */}
          <div className="p-6 bg-gray-50 border-b border-gray-100">
            <h3 className="text-2xl font-bold text-gray-900 mb-1">{lead.company || lead.name}</h3>
            {lead.company && <p className="text-gray-500 font-medium text-sm flex items-center gap-1.5"><UserIcon className="w-3.5 h-3.5" /> Point of Contact: {lead.name}</p>}
            
            <div className="mt-4 flex items-center gap-3">
              <span className="px-2.5 py-1 bg-yellow-100 text-yellow-700 text-xs font-semibold rounded-full uppercase tracking-wide">
                Status: {lead.status}
              </span>
              <span className="px-2.5 py-1 bg-gray-200 text-gray-700 text-xs font-semibold rounded-full uppercase tracking-wide">
                Source: {lead.source}
              </span>
            </div>
          </div>

          {/* Details */}
          <div className="p-6 space-y-4 border-b border-gray-100">
            <h4 className="font-semibold text-sm text-gray-900 uppercase tracking-wide">Contact Information</h4>
            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600">{lead.email || "No email provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600">{lead.phone || "No phone provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Building className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600">{lead.company || "No company provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600">Created: {new Date(lead.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="p-6">
            <h4 className="font-semibold text-sm text-gray-900 uppercase tracking-wide mb-4">Activity & Notes</h4>
            
            {/* New Note Form */}
            <form onSubmit={handleAddNote} className="mb-6 relative">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Log a call, meeting, or internal note..."
                className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none resize-none"
                rows={3}
              />
              <button 
                type="submit" 
                disabled={!newNote.trim()}
                className="absolute bottom-3 right-3 bg-blue-600 text-white rounded-lg p-2 disabled:bg-gray-300 hover:bg-blue-700 transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-4">
              {notes.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4 border border-dashed rounded-lg">No notes recorded yet</p>
              ) : (
                notes.map((note) => (
                  <div key={note.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-blue-700">{note.authorName?.[0] || "?"}</span>
                    </div>
                    <div className="flex-1 bg-gray-50 rounded-xl p-3 rounded-tl-sm border border-gray-100">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-medium text-gray-900">{note.authorName}</span>
                        <span className="text-[10px] text-gray-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(note.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">{note.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
