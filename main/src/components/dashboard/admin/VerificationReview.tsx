"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  ExternalLink,
  ChevronLeft,
  Loader2,
  User,
  Stethoscope,
  FileCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  approveVerification,
  rejectVerification,
  requestMoreInfo,
} from "@/app/dashboard/admin/_actions";
import { cn } from "@/lib/utils";

type DocStatus = "pending" | "accepted" | "rejected";
type VerificationStatus =
  | "unverified"
  | "documents_submitted"
  | "under_review"
  | "verified"
  | "rejected";

interface Document {
  id: string;
  type: string;
  fileUrl: string;
  fileName: string;
  fileSize: number | null;
  mimeType: string | null;
  uploadedAt: Date;
  status: string;
}

interface ProfileDetail {
  userId: string;
  specialty: string;
  subSpecialty: string | null;
  licenseNumber: string | null;
  licenseState: string | null;
  medicalCouncilId: string | null;
  yearsExperience: number | null;
  bio: string | null;
  languages: string[] | null;
  consultationFee: string | null;
  verificationStatus: string;
  rejectionReason: string | null;
  verifiedAt: Date | null;
  name: string | null;
  email: string | null;
}

interface VerificationReviewProps {
  profile: ProfileDetail;
  documents: Document[];
}

const DOC_LABELS: Record<string, string> = {
  degree_certificate:    "Medical Degree Certificate",
  council_registration:  "Medical Council Registration",
  government_id:         "Government-Issued Photo ID",
  profile_photo:         "Professional Headshot",
  specialty_certificate: "Specialty Board Certification",
  malpractice_insurance: "Malpractice Insurance",
  affiliation_letter:    "Hospital Affiliation Letter",
};

function formatBytes(bytes: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentCard({ doc }: { doc: Document }) {
  const [preview, setPreview] = useState(false);
  const isImage = doc.mimeType?.startsWith("image/") || doc.fileUrl.startsWith("data:image");
  const isBase64 = doc.fileUrl.startsWith("data:");

  return (
    <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0">
          {isImage ? (
            <ImageIcon className="w-4 h-4 text-gray-400" />
          ) : (
            <FileText className="w-4 h-4 text-gray-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">
            {DOC_LABELS[doc.type] ?? doc.type.replace(/_/g, " ")}
          </p>
          <p className="text-xs text-gray-500 truncate">{doc.fileName}</p>
          <p className="text-xs text-gray-400">{formatBytes(doc.fileSize)}</p>
        </div>
        <div className="flex gap-2 shrink-0">
          {isBase64 ? (
            <button
              onClick={() => setPreview(!preview)}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              {preview ? "Hide" : "Preview"}
            </button>
          ) : (
            <a
              href={doc.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              View <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {preview && isBase64 && (
        <div className="mt-3">
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={doc.fileUrl}
              alt={doc.fileName}
              className="max-w-full max-h-64 rounded-lg border border-gray-200 object-contain"
            />
          ) : (
            <p className="text-xs text-gray-500 italic">
              PDF preview not available. File is stored as base64.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function VerificationReview({ profile, documents }: VerificationReviewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [action, setAction] = useState<"approve" | "reject" | "request" | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const statusColor: Record<VerificationStatus, string> = {
    unverified:           "bg-gray-100 text-gray-600",
    documents_submitted:  "bg-blue-100 text-blue-700",
    under_review:         "bg-amber-100 text-amber-700",
    verified:             "bg-teal-100 text-teal-700",
    rejected:             "bg-red-100 text-red-700",
  };

  const statusLabel: Record<VerificationStatus, string> = {
    unverified:           "Not started",
    documents_submitted:  "Pending review",
    under_review:         "Needs more info",
    verified:             "Verified",
    rejected:             "Rejected",
  };

  async function handleApprove() {
    setError(null);
    startTransition(async () => {
      try {
        await approveVerification(profile.userId);
        router.push("/dashboard/admin/verifications");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Action failed");
      }
    });
  }

  async function handleReject() {
    if (!reason.trim()) { setError("Please provide a rejection reason."); return; }
    setError(null);
    startTransition(async () => {
      try {
        await rejectVerification(profile.userId, reason);
        router.push("/dashboard/admin/verifications");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Action failed");
      }
    });
  }

  async function handleRequestMore() {
    if (!reason.trim()) { setError("Please specify what additional information is needed."); return; }
    setError(null);
    startTransition(async () => {
      try {
        await requestMoreInfo(profile.userId, reason);
        router.push("/dashboard/admin/verifications");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Action failed");
      }
    });
  }

  const currentStatus = profile.verificationStatus as VerificationStatus;
  const alreadyVerified = currentStatus === "verified";

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* Back */}
      <Link
        href="/dashboard/admin/verifications"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Verifications
      </Link>

      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-start gap-4">
        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center shrink-0 text-blue-700 text-lg font-bold">
          {profile.name?.charAt(0).toUpperCase() ?? "?"}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-xl font-bold text-gray-900">Dr. {profile.name ?? "Unknown"}</h2>
            <span
              className={cn(
                "text-xs font-medium px-2.5 py-1 rounded-full",
                statusColor[currentStatus] ?? "bg-gray-100 text-gray-600"
              )}
            >
              {statusLabel[currentStatus] ?? currentStatus}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">{profile.email}</p>
          <p className="text-sm text-gray-600 mt-0.5">{profile.specialty}</p>
        </div>
      </div>

      {/* Professional info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <Stethoscope className="w-4 h-4 text-gray-400" />
          <h3 className="font-semibold text-gray-900 text-sm">Professional Information</h3>
        </div>
        <div className="p-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          {[
            ["Specialty",           profile.specialty || "—"],
            ["Sub-specialty",       profile.subSpecialty || "—"],
            ["License Number",      profile.licenseNumber || "—"],
            ["License State",       profile.licenseState || "—"],
            ["Medical Council ID",  profile.medicalCouncilId || "—"],
            ["Experience",          profile.yearsExperience ? `${profile.yearsExperience} years` : "—"],
            ["Consultation Fee",    profile.consultationFee ? `$${profile.consultationFee}` : "—"],
            ["Languages",           Array.isArray(profile.languages) ? profile.languages.join(", ") : "—"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
              <p className="text-gray-800 mt-0.5">{value}</p>
            </div>
          ))}
          {profile.bio && (
            <div className="col-span-2">
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Bio</p>
              <p className="text-gray-800 mt-0.5 text-sm leading-relaxed">{profile.bio}</p>
            </div>
          )}
        </div>
      </div>

      {/* Documents */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <FileCheck className="w-4 h-4 text-gray-400" />
          <h3 className="font-semibold text-gray-900 text-sm">
            Submitted Documents ({documents.length})
          </h3>
        </div>
        <div className="p-5 grid gap-3">
          {documents.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No documents uploaded yet.</p>
          ) : (
            documents.map((doc) => <DocumentCard key={doc.id} doc={doc} />)
          )}
        </div>
      </div>

      {/* Previous rejection reason */}
      {profile.rejectionReason && currentStatus !== "verified" && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Previous note</p>
            <p className="text-sm text-amber-700 mt-0.5">{profile.rejectionReason}</p>
          </div>
        </div>
      )}

      {/* Action panel */}
      {!alreadyVerified && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
            <User className="w-4 h-4 text-gray-400" />
            Admin Actions
          </h3>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => setAction("approve")}
              disabled={isPending}
              className="bg-teal-600 hover:bg-teal-700 text-white gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve
            </Button>
            <Button
              onClick={() => setAction("request")}
              disabled={isPending}
              variant="outline"
              className="border-amber-300 text-amber-700 hover:bg-amber-50 gap-2"
            >
              <AlertTriangle className="w-4 h-4" />
              Request More Info
            </Button>
            <Button
              onClick={() => setAction("reject")}
              disabled={isPending}
              variant="outline"
              className="border-red-200 text-red-600 hover:bg-red-50 gap-2"
            >
              <XCircle className="w-4 h-4" />
              Reject
            </Button>
          </div>

          {/* Confirm approve */}
          {action === "approve" && (
            <div className="rounded-xl bg-teal-50 border border-teal-200 p-4 space-y-3">
              <p className="text-sm text-teal-800 font-medium">
                Approve Dr. {profile.name}&apos;s verification?
              </p>
              <p className="text-xs text-teal-600">
                This will grant full dashboard access and display the Verified badge on their profile.
              </p>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <div className="flex gap-2">
                <Button
                  onClick={handleApprove}
                  disabled={isPending}
                  className="bg-teal-600 hover:bg-teal-700 text-white gap-2"
                >
                  {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Confirm Approval
                </Button>
                <Button variant="outline" onClick={() => setAction(null)} className="border-gray-200">
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Reject / Request more info form */}
          {(action === "reject" || action === "request") && (
            <div
              className={cn(
                "rounded-xl border p-4 space-y-3",
                action === "reject"
                  ? "bg-red-50 border-red-200"
                  : "bg-amber-50 border-amber-200"
              )}
            >
              <p
                className={cn(
                  "text-sm font-medium",
                  action === "reject" ? "text-red-800" : "text-amber-800"
                )}
              >
                {action === "reject" ? "Rejection reason" : "What additional information is needed?"}
              </p>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  action === "reject"
                    ? "e.g., License number could not be verified. Please re-upload a clearer copy."
                    : "e.g., Please upload a clearer copy of your medical council registration certificate."
                }
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none bg-white"
              />
              {error && <p className="text-xs text-red-600">{error}</p>}
              <div className="flex gap-2">
                <Button
                  onClick={action === "reject" ? handleReject : handleRequestMore}
                  disabled={isPending}
                  className={cn(
                    "gap-2",
                    action === "reject"
                      ? "bg-red-600 hover:bg-red-700 text-white"
                      : "bg-amber-500 hover:bg-amber-600 text-white"
                  )}
                >
                  {isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : action === "reject" ? (
                    <XCircle className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                  {action === "reject" ? "Confirm Rejection" : "Send Request"}
                </Button>
                <Button variant="outline" onClick={() => { setAction(null); setReason(""); setError(null); }} className="border-gray-200">
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {alreadyVerified && (
        <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-teal-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-teal-800">This doctor is verified</p>
            {profile.verifiedAt && (
              <p className="text-xs text-teal-600 mt-0.5">
                Approved on {new Date(profile.verifiedAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
