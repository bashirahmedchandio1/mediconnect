"use client";

import { useState } from "react";
import { LeadsKanban } from "@/components/dashboard/admin/crm/LeadsKanban";
import { LeadDetail } from "@/components/dashboard/admin/crm/LeadDetail";
import { Plus, X } from "lucide-react";

export default function AdminCrmLeadsPage() {
  const [selectedLead, setSelectedLead] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", company: "", source: "organic" });
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  async function handleAddLead(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/crm/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setForm({ name: "", email: "", phone: "", company: "", source: "organic" });
        setShowAddForm(false);
        setRefreshKey((k) => k + 1);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full h-full overflow-y-auto">
      <div className="px-6 pt-6 mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lead Pipeline</h1>
          <p className="text-gray-500 text-sm mt-1">Drag leads between columns to update their stage.</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Lead
        </button>
      </div>

      <div className="px-6 pb-20">
        <LeadsKanban key={refreshKey} onSelectLead={setSelectedLead} />
      </div>

      {selectedLead && (
        <LeadDetail leadId={selectedLead} onClose={() => setSelectedLead(null)} />
      )}

      {showAddForm && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setShowAddForm(false)} />
          <div className="fixed inset-y-0 right-0 w-[420px] max-w-full bg-white shadow-xl z-50 flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="font-semibold text-lg">New Lead</h2>
              <button onClick={() => setShowAddForm(false)} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddLead} className="flex-1 p-6 space-y-4 overflow-y-auto">
              {[
                { label: "Name *", field: "name", placeholder: "Full name or point of contact" },
                { label: "Email", field: "email", placeholder: "email@example.com" },
                { label: "Phone", field: "phone", placeholder: "+1 555 000 0000" },
                { label: "Company", field: "company", placeholder: "Company or clinic name" },
              ].map(({ label, field, placeholder }) => (
                <div key={field}>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">{label}</label>
                  <input
                    value={(form as any)[field]}
                    onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
                    placeholder={placeholder}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">Source</label>
                <select
                  value={form.source}
                  onChange={(e) => setForm((f) => ({ ...f, source: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
                >
                  {["organic", "referral", "ads", "demo"].map((s) => (
                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={saving || !form.name.trim()}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-xl font-semibold text-sm transition-colors"
              >
                {saving ? "Creating…" : "Create Lead"}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
