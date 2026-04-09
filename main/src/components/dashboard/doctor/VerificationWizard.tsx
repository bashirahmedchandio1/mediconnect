"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  FileText,
  Image as ImageIcon,
  X,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  submitProfessionalInfo,
  saveVerificationDocument,
  submitForVerification,
} from "@/app/dashboard/doctor/_actions";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Step1Data {
  specialty: string;
  subSpecialty: string;
  licenseNumber: string;
  licenseState: string;
  medicalCouncilId: string;
  yearsExperience: string;
  languages: string;
  bio: string;
  consultationFee: string;
}

interface DocFile {
  fileUrl: string; // base64 data URL
  fileName: string;
  fileSize: number;
  mimeType: string;
}

type DocType =
  | "degree_certificate"
  | "council_registration"
  | "government_id"
  | "profile_photo"
  | "specialty_certificate"
  | "malpractice_insurance";

interface DocSpec {
  type: DocType;
  label: string;
  description: string;
  accept: string;
  required: boolean;
}

const DOCS: DocSpec[] = [
  {
    type: "degree_certificate",
    label: "Medical Degree Certificate",
    description: "MBBS / MD or equivalent degree certificate",
    accept: ".pdf,.jpg,.jpeg,.png",
    required: true,
  },
  {
    type: "council_registration",
    label: "Medical Council Registration",
    description: "Registration certificate from medical council",
    accept: ".pdf,.jpg,.jpeg,.png",
    required: true,
  },
  {
    type: "government_id",
    label: "Government-Issued Photo ID",
    description: "Passport, driver's license, or national ID",
    accept: ".pdf,.jpg,.jpeg,.png",
    required: true,
  },
  {
    type: "profile_photo",
    label: "Professional Headshot",
    description: "Clear, front-facing photo for your profile",
    accept: ".jpg,.jpeg,.png",
    required: true,
  },
  {
    type: "specialty_certificate",
    label: "Specialty Board Certification",
    description: "Required if applying as a specialist",
    accept: ".pdf,.jpg,.jpeg,.png",
    required: false,
  },
  {
    type: "malpractice_insurance",
    label: "Malpractice Insurance Certificate",
    description: "Recommended — provides additional assurance to patients",
    accept: ".pdf",
    required: false,
  },
];

const SPECIALTIES = [
  "General Practice",
  "Internal Medicine",
  "Cardiology",
  "Dermatology",
  "Endocrinology",
  "Gastroenterology",
  "Neurology",
  "Obstetrics & Gynecology",
  "Oncology",
  "Ophthalmology",
  "Orthopedics",
  "Pediatrics",
  "Psychiatry",
  "Pulmonology",
  "Radiology",
  "Surgery",
  "Urology",
  "Other",
];

// ─── Helper ───────────────────────────────────────────────────────────────────

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Step indicators ──────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: number }) {
  const steps = ["Professional Info", "Documents", "Review & Submit"];
  return (
    <div className="flex items-center gap-2 mb-8">
      {steps.map((label, i) => {
        const idx = i + 1;
        const done = idx < current;
        const active = idx === current;
        return (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`flex items-center gap-2 ${
                active ? "text-blue-700" : done ? "text-teal-600" : "text-gray-400"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  done
                    ? "bg-teal-100 text-teal-700"
                    : active
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {done ? <CheckCircle2 className="w-4 h-4" /> : idx}
              </div>
              <span className="text-sm font-medium hidden sm:block">{label}</span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`flex-1 h-px w-8 ${done ? "bg-teal-300" : "bg-gray-200"}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Step 1: Professional Info ────────────────────────────────────────────────

function Step1({
  data,
  onChange,
  onNext,
  loading,
  error,
}: {
  data: Step1Data;
  onChange: (d: Partial<Step1Data>) => void;
  onNext: () => void;
  loading: boolean;
  error: string | null;
}) {
  const field = (
    label: string,
    key: keyof Step1Data,
    opts?: { required?: boolean; placeholder?: string; type?: string; rows?: number }
  ) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {opts?.required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {opts?.rows ? (
        <textarea
          rows={opts.rows}
          value={data[key]}
          onChange={(e) => onChange({ [key]: e.target.value })}
          placeholder={opts.placeholder}
          className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
        />
      ) : (
        <input
          type={opts?.type ?? "text"}
          value={data[key]}
          onChange={(e) => onChange({ [key]: e.target.value })}
          placeholder={opts?.placeholder}
          className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Specialty <span className="text-red-500">*</span>
        </label>
        <select
          value={data.specialty}
          onChange={(e) => onChange({ specialty: e.target.value })}
          className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
        >
          <option value="">Select your specialty…</option>
          {SPECIALTIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {field("Sub-specialty (optional)", "subSpecialty", {
        placeholder: "e.g., Interventional Cardiology",
      })}

      <div className="grid grid-cols-2 gap-4">
        {field("License Number", "licenseNumber", {
          required: true,
          placeholder: "e.g., ML-123456",
        })}
        {field("License State / Country", "licenseState", {
          placeholder: "e.g., California, USA",
        })}
      </div>

      {field("Medical Council ID", "medicalCouncilId", {
        placeholder: "Registration number with medical council",
      })}

      <div className="grid grid-cols-2 gap-4">
        {field("Years of Experience", "yearsExperience", {
          required: true,
          type: "number",
          placeholder: "e.g., 10",
        })}
        {field("Consultation Fee (USD)", "consultationFee", {
          type: "number",
          placeholder: "e.g., 75",
        })}
      </div>

      {field("Languages Spoken", "languages", {
        required: true,
        placeholder: "e.g., English, Spanish, French (comma-separated)",
      })}

      {field("Professional Bio", "bio", {
        rows: 4,
        placeholder:
          "Briefly describe your experience, approach to care, and areas of expertise…",
      })}

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-xl px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <Button
        onClick={onNext}
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        Continue to Documents
        <ChevronRight className="w-4 h-4" />
      </Button>
    </div>
  );
}

// ─── Step 2: Document Upload ──────────────────────────────────────────────────

function DocumentSlot({
  spec,
  file,
  onFile,
}: {
  spec: DocSpec;
  file: DocFile | null;
  onFile: (f: DocFile | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [converting, setConverting] = useState(false);
  const [sizeWarning, setSizeWarning] = useState(false);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    if (!picked) return;

    if (picked.size > 5 * 1024 * 1024) {
      setSizeWarning(true);
      return;
    }
    setSizeWarning(false);
    setConverting(true);
    try {
      const base64 = await fileToBase64(picked);
      onFile({
        fileUrl: base64,
        fileName: picked.name,
        fileSize: picked.size,
        mimeType: picked.type,
      });
    } finally {
      setConverting(false);
    }
  }

  const isImage = file?.mimeType?.startsWith("image/");

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors ${
        file
          ? "border-teal-200 bg-teal-50/40"
          : "border-gray-200 bg-white hover:border-blue-200"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            file ? "bg-teal-100" : "bg-gray-100"
          }`}
        >
          {file ? (
            isImage ? (
              <ImageIcon className="w-4 h-4 text-teal-600" />
            ) : (
              <FileText className="w-4 h-4 text-teal-600" />
            )
          ) : (
            <Upload className="w-4 h-4 text-gray-400" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-gray-900">{spec.label}</p>
            {spec.required ? (
              <span className="text-xs font-medium bg-red-50 text-red-500 px-1.5 py-0.5 rounded-full">
                Required
              </span>
            ) : (
              <span className="text-xs font-medium bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">
                Optional
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">{spec.description}</p>

          {file ? (
            <div className="mt-2 flex items-center gap-2">
              {isImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={file.fileUrl}
                  alt="preview"
                  className="w-8 h-8 object-cover rounded-lg border border-gray-200"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-teal-700 truncate">{file.fileName}</p>
                <p className="text-xs text-gray-400">{formatBytes(file.fileSize)}</p>
              </div>
              <button
                onClick={() => {
                  onFile(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}
                className="p-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-2">
              {sizeWarning && (
                <p className="text-xs text-red-500 mb-1">File exceeds 5 MB limit. Please use a smaller file.</p>
              )}
              <button
                onClick={() => inputRef.current?.click()}
                disabled={converting}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
              >
                {converting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {converting ? "Processing…" : "Choose file"}
              </button>
            </div>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={spec.accept}
        className="hidden"
        onChange={handleChange}
      />
    </div>
  );
}

function Step2({
  docs,
  onDoc,
  onNext,
  onBack,
  error,
}: {
  docs: Partial<Record<DocType, DocFile>>;
  onDoc: (type: DocType, file: DocFile | null) => void;
  onNext: () => void;
  onBack: () => void;
  error: string | null;
}) {
  const requiredMissing = DOCS.filter(
    (d) => d.required && !docs[d.type]
  ).map((d) => d.label);

  return (
    <div className="space-y-4">
      <div className="grid gap-3">
        {DOCS.map((spec) => (
          <DocumentSlot
            key={spec.type}
            spec={spec}
            file={docs[spec.type] ?? null}
            onFile={(f) => onDoc(spec.type, f)}
          />
        ))}
      </div>

      <p className="text-xs text-gray-400 text-center">
        Accepted: PDF, JPG, PNG · Max 5 MB per file
      </p>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-xl px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {requiredMissing.length > 0 && (
        <div className="text-xs text-gray-400 bg-gray-50 rounded-xl px-3 py-2">
          Still required: {requiredMissing.join(", ")}
        </div>
      )}

      <div className="flex gap-3 pt-1">
        <Button
          variant="outline"
          onClick={onBack}
          className="flex-1 gap-1 border-gray-200"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </Button>
        <Button
          onClick={onNext}
          disabled={requiredMissing.length > 0}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white gap-1 disabled:opacity-50"
        >
          Review
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

// ─── Step 3: Review & Submit ──────────────────────────────────────────────────

function Step3({
  step1Data,
  docs,
  onSubmit,
  onBack,
  loading,
  error,
}: {
  step1Data: Step1Data;
  docs: Partial<Record<DocType, DocFile>>;
  onSubmit: () => void;
  onBack: () => void;
  loading: boolean;
  error: string | null;
}) {
  const [agreed, setAgreed] = useState(false);

  const uploadedDocs = DOCS.filter((d) => docs[d.type]);

  return (
    <div className="space-y-5">
      {/* Professional info summary */}
      <div className="bg-gray-50 rounded-2xl p-4 space-y-2">
        <h4 className="text-sm font-semibold text-gray-700">Professional Information</h4>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {[
            ["Specialty", step1Data.specialty],
            ["License #", step1Data.licenseNumber || "—"],
            ["Experience", step1Data.yearsExperience ? `${step1Data.yearsExperience} years` : "—"],
            ["Fee", step1Data.consultationFee ? `$${step1Data.consultationFee}` : "—"],
            ["Languages", step1Data.languages || "—"],
          ].map(([label, value]) => (
            <div key={label}>
              <span className="text-gray-500">{label}: </span>
              <span className="font-medium text-gray-800">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Documents summary */}
      <div className="bg-gray-50 rounded-2xl p-4 space-y-2">
        <h4 className="text-sm font-semibold text-gray-700">
          Documents ({uploadedDocs.length})
        </h4>
        <div className="space-y-1">
          {DOCS.map((spec) => {
            const uploaded = !!docs[spec.type];
            return (
              <div key={spec.type} className="flex items-center gap-2 text-sm">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    uploaded ? "text-teal-500" : "text-gray-300"
                  }`}
                />
                <span className={uploaded ? "text-gray-700" : "text-gray-400"}>
                  {spec.label}
                  {!uploaded && spec.required && (
                    <span className="text-red-400 ml-1">(missing)</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Declaration */}
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 accent-blue-600"
        />
        <span className="text-sm text-gray-600">
          I declare that all information and documents submitted are accurate, genuine, and belong
          to me. I understand that providing false information may result in permanent account
          suspension.
        </span>
      </label>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-xl px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="flex gap-3 pt-1">
        <Button
          variant="outline"
          onClick={onBack}
          disabled={loading}
          className="flex-1 gap-1 border-gray-200"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </Button>
        <Button
          onClick={onSubmit}
          disabled={!agreed || loading}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white gap-2 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Shield className="w-4 h-4" />
          )}
          {loading ? "Submitting…" : "Submit for Verification"}
        </Button>
      </div>
    </div>
  );
}

// ─── Wizard container ─────────────────────────────────────────────────────────

interface VerificationWizardProps {
  initialStatus?: string;
}

export default function VerificationWizard({ initialStatus }: VerificationWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const [step1Data, setStep1Data] = useState<Step1Data>({
    specialty: "",
    subSpecialty: "",
    licenseNumber: "",
    licenseState: "",
    medicalCouncilId: "",
    yearsExperience: "",
    languages: "",
    bio: "",
    consultationFee: "",
  });

  const [docs, setDocs] = useState<Partial<Record<DocType, DocFile>>>({});

  function updateDoc(type: DocType, file: DocFile | null) {
    setDocs((prev) => {
      const next = { ...prev };
      if (file) next[type] = file;
      else delete next[type];
      return next;
    });
  }

  async function handleStep1Next() {
    setError(null);
    if (!step1Data.specialty) {
      setError("Please select your specialty.");
      return;
    }
    if (!step1Data.licenseNumber) {
      setError("Please enter your license number.");
      return;
    }
    if (!step1Data.yearsExperience || Number(step1Data.yearsExperience) < 0) {
      setError("Please enter your years of experience.");
      return;
    }
    if (!step1Data.languages) {
      setError("Please enter at least one language.");
      return;
    }

    setLoading(true);
    try {
      await submitProfessionalInfo({
        specialty: step1Data.specialty,
        subSpecialty: step1Data.subSpecialty || undefined,
        licenseNumber: step1Data.licenseNumber || undefined,
        licenseState: step1Data.licenseState || undefined,
        medicalCouncilId: step1Data.medicalCouncilId || undefined,
        yearsExperience: Number(step1Data.yearsExperience),
        languages: step1Data.languages.split(",").map((l) => l.trim()).filter(Boolean),
        bio: step1Data.bio || undefined,
        consultationFee: step1Data.consultationFee ? Number(step1Data.consultationFee) : undefined,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      setStep(2);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStep3Submit() {
    setError(null);
    setLoading(true);
    try {
      // Save all documents
      for (const [type, doc] of Object.entries(docs) as [DocType, DocFile][]) {
        await saveVerificationDocument({
          type,
          fileUrl: doc.fileUrl,
          fileName: doc.fileName,
          fileSize: doc.fileSize,
          mimeType: doc.mimeType,
        });
      }
      // Submit for verification
      await submitForVerification();
      setSubmitted(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-10 space-y-4"
      >
        <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9 text-teal-500" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">Documents Submitted!</h3>
        <p className="text-gray-500 text-sm max-w-xs mx-auto">
          Your verification is under review. We&apos;ll notify you within 2 business days.
        </p>
        <Button
          onClick={() => router.push("/dashboard/doctor")}
          className="bg-blue-600 hover:bg-blue-700 text-white mt-2"
        >
          Back to Dashboard
        </Button>
      </motion.div>
    );
  }

  return (
    <div>
      <StepIndicator current={step} />

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {step === 1 && (
            <Step1
              data={step1Data}
              onChange={(d) => setStep1Data((prev) => ({ ...prev, ...d }))}
              onNext={handleStep1Next}
              loading={loading}
              error={error}
            />
          )}
          {step === 2 && (
            <Step2
              docs={docs}
              onDoc={updateDoc}
              onNext={() => { setError(null); setStep(3); }}
              onBack={() => { setError(null); setStep(1); }}
              error={error}
            />
          )}
          {step === 3 && (
            <Step3
              step1Data={step1Data}
              docs={docs}
              onSubmit={handleStep3Submit}
              onBack={() => { setError(null); setStep(2); }}
              loading={loading}
              error={error}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
