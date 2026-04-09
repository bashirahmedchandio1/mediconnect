"use client";

import { useState, useTransition, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  Upload,
  Download,
  Trash2,
  Filter,
  FileText,
  Image,
  File,
  X,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { createHealthRecord, deleteHealthRecord } from "../_actions";

interface HealthRecord {
  id: string;
  type: string;
  title: string;
  description: string | null;
  fileUrl: string;
  fileSize: number | null;
  mimeType: string | null;
  recordDate: Date | null;
  createdAt: Date;
}

const typeConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  lab: { label: "Lab Result", color: "bg-blue-50 text-blue-700", icon: FileText },
  imaging: { label: "Imaging", color: "bg-purple-50 text-purple-700", icon: Image },
  report: { label: "Report", color: "bg-green-50 text-green-700", icon: FileText },
  prescription: { label: "Prescription", color: "bg-indigo-50 text-indigo-700", icon: FileText },
  other: { label: "Other", color: "bg-gray-100 text-gray-600", icon: File },
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function HealthRecordsClient({ records: initial }: { records: HealthRecord[] }) {
  const [records, setRecords] = useState(initial);
  const [filter, setFilter] = useState("all");
  const [showUpload, setShowUpload] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadType, setUploadType] = useState("lab");
  const [uploadDescription, setUploadDescription] = useState("");
  const [uploadDate, setUploadDate] = useState("");
  const [uploadFileUrl, setUploadFileUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = filter === "all" ? records : records.filter((r) => r.type === filter);

  function handleUpload() {
    if (!uploadTitle || !uploadFileUrl) return;
    startTransition(async () => {
      await createHealthRecord({
        type: uploadType,
        title: uploadTitle,
        description: uploadDescription || undefined,
        fileUrl: uploadFileUrl,
        recordDate: uploadDate ? new Date(uploadDate) : undefined,
      });
      setShowUpload(false);
      setUploadTitle("");
      setUploadFileUrl("");
      setUploadDescription("");
      setUploadDate("");
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteHealthRecord(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
    });
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-gray-400" />
          {["all", "lab", "imaging", "report", "prescription", "other"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                filter === f ? "bg-teal-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {f === "all" ? "All" : typeConfig[f]?.label ?? f}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          className="bg-teal-600 hover:bg-teal-700 text-white gap-1.5"
          onClick={() => setShowUpload(true)}
        >
          <Plus className="w-4 h-4" /> Upload Record
        </Button>
      </div>

      {/* Records grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((record, i) => {
          const cfg = typeConfig[record.type] ?? typeConfig.other;
          const RecordIcon = cfg.icon;
          return (
            <motion.div
              key={record.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center shrink-0">
                  <RecordIcon className="w-5 h-5 text-gray-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-gray-900 text-sm truncate">{record.title}</p>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cfg.color}`}>
                      {cfg.label}
                    </span>
                  </div>
                  {record.description && (
                    <p className="text-xs text-gray-500 mt-0.5 truncate">{record.description}</p>
                  )}
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                    <span>{format(new Date(record.createdAt), "MMM d, yyyy")}</span>
                    {record.fileSize && <span>{formatBytes(record.fileSize)}</span>}
                  </div>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <a href={record.fileUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                  <Button variant="outline" size="sm" className="w-full text-xs gap-1">
                    <Download className="w-3 h-3" /> Download
                  </Button>
                </a>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-400 hover:text-red-600 hover:bg-red-50"
                  onClick={() => handleDelete(record.id)}
                  disabled={isPending}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Heart className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No health records found</p>
          <Button
            variant="ghost"
            size="sm"
            className="text-teal-600 mt-2 gap-1"
            onClick={() => setShowUpload(true)}
          >
            <Upload className="w-4 h-4" /> Upload your first record
          </Button>
        </div>
      )}

      {/* Upload modal */}
      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowUpload(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Upload Health Record</h3>
                <button onClick={() => setShowUpload(false)} className="p-1 rounded-lg hover:bg-gray-100">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Title *</label>
                  <input
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Blood Test Results - Jan 2026"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Type</label>
                  <select
                    value={uploadType}
                    onChange={(e) => setUploadType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    {Object.entries(typeConfig).map(([v, c]) => (
                      <option key={v} value={v}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">File URL *</label>
                  <input
                    type="url"
                    value={uploadFileUrl}
                    onChange={(e) => setUploadFileUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <p className="text-xs text-gray-400 mt-1">Upload to your storage and paste the URL</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Record Date</label>
                  <input
                    type="date"
                    value={uploadDate}
                    onChange={(e) => setUploadDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Description (optional)</label>
                  <textarea
                    value={uploadDescription}
                    onChange={(e) => setUploadDescription(e.target.value)}
                    rows={2}
                    placeholder="Brief description..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowUpload(false)} className="flex-1">Cancel</Button>
                <Button
                  onClick={handleUpload}
                  disabled={isPending || !uploadTitle || !uploadFileUrl}
                  className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
                >
                  {isPending ? "Saving..." : "Save Record"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
