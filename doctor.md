# Doctor Dashboard — Planning Document

> **Project:** MediConnect Telemedicine SaaS
> **Stack:** Next.js 16 · TypeScript · better-auth · Drizzle ORM · NeonDB · Tailwind CSS 4 · shadcn/ui · GetStream Chat + Video SDK
> **Date:** 2026-04-02
> **Branch:** feature/doctor-dashboard (target merge → main)
> **Related:** See `patient.md` for the patient-side counterpart of all shared features.

---

## 1. Executive Summary

The doctor dashboard is the professional workspace for verified medical practitioners on MediConnect. It covers: identity and credential verification (gated badge system), schedule and appointment management, real-time video consultations and chat via GetStream, patient record access, prescription writing, and AI-assisted clinical tools.

**Critical distinction from patient flow:** Doctors cannot access any patient features until their credentials are verified by an admin. A `pending` doctor gets a locked dashboard with a verification status tracker. A `verified` doctor gets the full workspace.

The existing codebase has a `DoctorDashboard.tsx` shell with mock data. This plan builds every sub-page from the ground up, adds the full verification pipeline, and integrates GetStream for both chat and video.

---

## 2. Current State Audit

### What Exists
| Asset | Location | Status |
|---|---|---|
| Doctor dashboard shell | `src/components/dashboard/doctor/DoctorDashboard.tsx` | Mock data only |
| Doctor sidebar nav | `src/components/dashboard/Sidebar.tsx` | Links defined, no sub-pages |
| Auth + RBAC | `src/lib/auth.ts` | `userType: "doctor"` field exists |
| DB schema | `src/lib/db/schema.ts` | No doctor-specific tables |
| GetStream API keys | `.env.local` | Configured, unused |
| Doctor routes | `/dashboard/doctor/*` | All sub-routes return 404 |

### What Is Missing
- `doctor_profiles` table (specialty, bio, license, availability, verification status)
- `doctor_verification_documents` table (uploaded credential files)
- Admin verification review workflow
- All doctor sub-pages (appointments, patients, consultations, Rx, messages, schedule, earnings)
- GetStream Chat + Video integration for both doctor and patient sides
- Verified badge display on doctor profiles shown to patients
- Email notification on verification status change

---

## 3. Doctor Verification System (Core Gating Mechanism)

This is the most critical pre-requisite before a doctor can see any patients. No verification = locked dashboard.

### 3.1 Verification States

```
unverified  →  documents_submitted  →  under_review  →  verified
                                                    ↘  rejected (with reason)
```

| State | Dashboard Access | Badge |
|---|---|---|
| `unverified` | Only verification submission page | None |
| `documents_submitted` | Status tracker + read-only profile | "Pending" label |
| `under_review` | Status tracker + read-only profile | "Under Review" label |
| `verified` | Full doctor dashboard | ✓ Verified badge (teal checkmark) |
| `rejected` | Rejection reason + re-submit option | "Action Required" label |

### 3.2 Required Documents

Doctors must upload at least the following to submit for verification:

| Document | Field Name | Format | Required |
|---|---|---|---|
| Medical degree / MBBS / MD certificate | `degree_certificate` | PDF/JPG | Yes |
| Medical council registration certificate | `council_registration` | PDF/JPG | Yes |
| Government-issued photo ID (passport/driver's license) | `government_id` | PDF/JPG | Yes |
| Professional headshot | `profile_photo` | JPG/PNG | Yes |
| Specialty board certification | `specialty_certificate` | PDF/JPG | If specialist |
| Malpractice insurance certificate | `malpractice_insurance` | PDF | Recommended |
| Hospital/clinic affiliation letter | `affiliation_letter` | PDF | Optional |

### 3.3 Verification Flow (Doctor Side)

```
Doctor signs up → /onboarding (select "Doctor") → setUserRole("doctor")
  → /dashboard/doctor  (locked — verification required banner)
  → Click "Complete Verification" → /dashboard/doctor/verify
  → Step 1: Basic professional info
      · Full legal name, specialty, years of experience
      · Medical council registration number
      · Languages spoken, consultation fee
      · Bio (shown to patients)
  → Step 2: Document upload (drag-and-drop, max 10MB each)
      · Upload each required document
      · Real-time file type + size validation
      · Preview before submit
  → Step 3: Review & submit
      · Summary of all uploaded documents
      · Declaration checkbox: "All information is accurate and genuine"
      · Submit → status = "documents_submitted"
  → Confirmation screen: "Your documents are under review. We'll notify you within 2 business days."
  → Email sent: "Documents received — we'll be in touch"
```

### 3.4 Verification Flow (Admin Side)

```
Admin → /dashboard/admin/verifications
  → List of pending doctor verifications (sorted by submission date)
  → Click doctor row → /dashboard/admin/verifications/[doctorId]
  → View all submitted documents (inline PDF/image viewer)
  → Check license number against external registry (manual step, flagged in UI)
  → Action buttons:
      · "Approve" → sets verificationStatus = "verified", sends approval email
      · "Request More Info" → sets status = "under_review", sends email with specific ask
      · "Reject" → modal: enter rejection reason → sets status = "rejected", sends rejection email
```

### 3.5 Verified Badge Rules
- Badge (`✓ Verified`) appears on:
  - Doctor profile cards in patient's "Find a Doctor" page
  - Doctor's own profile header in dashboard
  - Appointment confirmation screens
  - Chat/video call headers
- Badge is **never** shown if `verificationStatus !== "verified"`
- Badge includes tooltip: "Identity and credentials verified by MediConnect"
- Re-verification required if doctor changes specialty or license number

---

## 4. Feature Roadmap

### Phase 1 — Foundation + Verification (Week 1–2)
**Goal:** DB schema, verification pipeline, locked/unlocked dashboard state.

- [ ] Extend Drizzle schema: `doctor_profiles`, `doctor_verification_documents`
- [ ] Run `db:generate` + `db:migrate`
- [ ] Build `/dashboard/doctor/verify` — multi-step verification form
- [ ] File upload for verification documents (server-side to secure storage)
- [ ] Dashboard gating: if `verificationStatus !== "verified"` show locked state
- [ ] Admin verification review UI at `/dashboard/admin/verifications`
- [ ] Email notifications: submission received, approved, rejected
- [ ] Wire `DoctorDashboard.tsx` stats to real DB once verified

### Phase 2 — Schedule & Appointments (Week 3–4)
**Goal:** Doctor can set availability and manage their appointment queue.

- [ ] `/dashboard/doctor/schedule` — weekly availability grid (set open time slots)
- [ ] `/dashboard/doctor/appointments` — queue: pending, confirmed, completed, cancelled
- [ ] Accept / decline / reschedule appointment actions
- [ ] Appointment detail page with patient info + reason for visit
- [ ] Blocked-out time management (vacation, unavailable periods)
- [ ] Calendar view (month/week) with appointment overlay

### Phase 3 — Real-Time Communication (Week 5)
**Goal:** Full GetStream Chat + Video integration, doctor side.

**GetStream Chat:**
- [ ] `/dashboard/doctor/messages` — channel list + chat thread per patient
- [ ] Send text, images, documents (lab results, prescriptions)
- [ ] Real-time notifications: badge count, browser notification
- [ ] Message search within channels
- [ ] Archived/closed channels for past patients

**GetStream Video (Video Consultations):**
- [ ] `/dashboard/doctor/consultations/[id]/room` — video call room
- [ ] Doctor initiates call or joins patient-created call (using `callId = appointmentId`)
- [ ] In-call: patient list, mute, camera, screen share (for sharing records), end call
- [ ] Post-call: consultation notes form auto-opens after call ends
- [ ] Recording consent prompt (if enabled); recording stored in consultation record
- [ ] Doctor can start instant consultation outside of scheduled appointment

### Phase 4 — Patient Management & Prescriptions (Week 6)
**Goal:** Doctor can view patient history and issue prescriptions digitally.

- [ ] `/dashboard/doctor/patients` — list of all patients who booked with this doctor
- [ ] `/dashboard/doctor/patients/[patientId]` — patient timeline: appointments, Rx, records
- [ ] Patient health record access (records patient has shared with this doctor)
- [ ] `/dashboard/doctor/prescriptions` — list of all issued prescriptions
- [ ] Prescription writer: medication, dosage, frequency, duration, instructions, refills
- [ ] Digital prescription PDF generation (downloadable by patient)
- [ ] Refill request review: approve/deny with note

### Phase 5 — AI Clinical Assistance (Week 7)
**Goal:** Claude API powers diagnostic suggestions and consultation preparation.

- [ ] Pre-consultation AI brief: summarize patient history + reason for visit before call
- [ ] During/after consultation: suggest ICD-10 codes based on symptoms noted
- [ ] Drug interaction checker (Claude + medication DB) when writing prescriptions
- [ ] Consultation note templates generated by AI based on appointment type + specialty
- [ ] Weekly practice summary: patient load, common diagnoses, ratings trend

### Phase 6 — Earnings, Ratings & Compliance (Week 8)
**Goal:** Production readiness, earnings visibility, compliance hardening.

- [ ] `/dashboard/doctor/earnings` — consultation fees, pending payouts, history
- [ ] Patient rating display (aggregate + per-consultation reviews)
- [ ] Respond to patient reviews
- [ ] HIPAA audit log: all patient PHI access events logged
- [ ] Session timeout + re-auth for sensitive operations (prescription writing)
- [ ] BAA (Business Associate Agreement) acceptance at account level
- [ ] Data export: doctor can export their consultation history

---

## 5. Database Schema Extensions

Add these tables to `src/lib/db/schema.ts`:

```typescript
// Core doctor profile (created after onboarding)
doctor_profiles {
  id, userId,
  verificationStatus: "unverified" | "documents_submitted" | "under_review" | "verified" | "rejected",
  rejectionReason,                  // set if rejected
  verifiedAt,                       // timestamp of admin approval
  verifiedBy,                       // admin userId who approved
  specialty, subSpecialty,
  licenseNumber, licenseState,
  medicalCouncilId,
  yearsExperience,
  languages: string[],              // JSON array
  bio,                              // public-facing description
  consultationFee,                  // in cents
  consultationDurationMinutes,      // default 30
  availabilityJson,                 // weekly recurring slots { day, startTime, endTime }[]
  timezone,
  rating,                           // 0–5, computed field
  reviewCount,
  totalConsultations,
  isAcceptingPatients: boolean,
  profilePhotoUrl,
  createdAt, updatedAt
}

// Uploaded verification documents
doctor_verification_documents {
  id, doctorId,
  type: "degree_certificate" | "council_registration" | "government_id" |
        "profile_photo" | "specialty_certificate" | "malpractice_insurance" | "affiliation_letter",
  fileUrl,                          // encrypted storage URL
  fileName, fileSize, mimeType,
  uploadedAt,
  reviewedAt,
  reviewNote,                       // admin's per-document note
  status: "pending" | "accepted" | "rejected"
}

// Doctor availability blocks (exceptions/overrides to recurring slots)
doctor_availability_blocks {
  id, doctorId,
  startAt, endAt,
  reason: "vacation" | "personal" | "conference" | "other",
  note
}

// Patient-doctor relationship (after first appointment)
patient_doctor_relationships {
  id, patientId, doctorId,
  firstAppointmentAt,
  lastAppointmentAt,
  isActive,
  getStreamChannelId              // pre-created chat channel ID
}

// Consultation notes (written by doctor post-call)
consultation_notes {
  id, consultationId, doctorId, patientId,
  chiefComplaint, history, examination,
  diagnosis, icd10Codes: string[],
  plan, followUpInDays,
  privateNotes,                   // not visible to patient
  createdAt, updatedAt
}

// Patient reviews for doctors
doctor_reviews {
  id, patientId, doctorId, appointmentId,
  rating: 1..5,
  comment,
  isAnonymous,
  doctorReply,
  createdAt
}

// Earnings records
earnings {
  id, doctorId, appointmentId,
  grossAmount, platformFee, netAmount,
  currency, status: "pending" | "paid" | "refunded",
  paidAt
}
```

---

## 6. UX Flow

### 6.1 Doctor Onboarding → Verification → Dashboard

```
Sign Up → /onboarding (select "Doctor")
  → setUserRole("doctor") → create doctor_profiles row (status: unverified)
  → /dashboard/doctor (LOCKED STATE)
```

**Locked State UI:**
```
┌─────────────────────────────────────────────────┐
│  Welcome, Dr. [Name]                             │
│  ┌────────────────────────────────────────────┐ │
│  │  🔒 Verification Required                  │ │
│  │                                            │ │
│  │  To start seeing patients, verify your     │ │
│  │  credentials. This protects patients and   │ │
│  │  your professional standing.               │ │
│  │                                            │ │
│  │  ● Upload documents      [ Not started ]   │ │
│  │  ● Admin review          [ Waiting ]       │ │
│  │  ● Account activated     [ Waiting ]       │ │
│  │                                            │ │
│  │  [ Start Verification →  ]                 │ │
│  └────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────┘
```

### 6.2 Verified Doctor Dashboard Overview

```
┌──────────────────────────────────────────────────────┐
│  DashboardHeader  (Dr. [Name] · ✓ Verified · date)   │
├──────────┬───────────────────────────────────────────┤
│          │  ┌── Stats Row ────────────────────────┐  │
│ Sidebar  │  │  Today's Appts · Pending · Earnings  │  │
│          │  │  Active Patients · Avg Rating         │  │
│ Overview │  └──────────────────────────────────────┘  │
│ Schedule │  ┌── Today's Schedule ─────────────────┐  │
│ Appts    │  │  Timeline of today's appointments    │  │
│ Patients │  │  with "Join Call" / "View" actions   │  │
│ Consults │  └──────────────────────────────────────┘  │
│ Messages │  ┌── Pending Approvals ────────────────┐  │
│ Rx       │  │  Refill requests · Review requests   │  │
│ Earnings │  └──────────────────────────────────────┘  │
│ Profile  │  ┌── AI Clinical Brief ────────────────┐  │
│          │  │  "Next: John D. — hypertension f/u   │  │
│          │  │   Last visit: 3mo ago · Rx: Lisinop." │  │
│          │  └──────────────────────────────────────┘  │
│          │  ┌── Recent Messages ──────────────────┐  │
│          │  └──────────────────────────────────────┘  │
└──────────┴───────────────────────────────────────────┘
```

### 6.3 Schedule Management Flow

```
/schedule
  → Weekly grid (Mon–Sun, 8am–8pm in 30min slots)
  → Click slot → Mark as "Available" or "Blocked"
  → Drag to select multi-slot blocks
  → Set recurring availability (e.g., Mon/Wed/Fri 9am–5pm)
  → Add vacation block → date range picker + reason
  → Save → patients can now book those slots in /find-doctor
```

### 6.4 Appointment Management Flow

```
/appointments
  → Filter tabs: Today · Upcoming · Pending · Completed · Cancelled
  → Appointment card: patient name, time, type (video/chat), reason
  → Actions:
      · "Confirm" (pending → confirmed)
      · "Reschedule" → propose new time → patient notified
      · "Cancel" → reason required → patient notified
  → Appointment detail: patient summary, health records shared, prior consultations
  → 10 min before: "Join Call" button activates (for video appointments)
```

### 6.5 Video Consultation Flow (GetStream Video)

```
Doctor clicks "Join Call" on appointment card
  → /dashboard/doctor/consultations/[id]/room
  → Pre-call: camera/mic check + connection quality indicator
  → Join → GetStream Video call (callId = appointmentId) created/joined
  → Waiting for patient (or patient already in waiting room)
  → Call connects (WebRTC)
  → In-call panel:
      Left: patient video (large) + doctor PiP
      Right: collapsible panel:
        · Patient info tab (name, age, reason for visit)
        · Health records tab (records shared by patient)
        · Chat tab (GetStream Chat, same channel)
        · Notes tab (live consultation notes input)
  → Controls: mute · camera · screen share · record (consent prompt) · end call
  → Call ends → Consultation notes form auto-populates (AI-suggested)
  → Doctor reviews, edits, and submits notes
  → Prescription writer opens (optional)
  → Patient receives post-call summary notification
```

### 6.6 Prescription Writing Flow

```
/prescriptions → "New Prescription" (or triggered post-consultation)
  → Search patient by name
  → Medication search with autocomplete
  → Fields: medication name, dosage, frequency, duration, instructions, refills allowed
  → AI drug interaction check (Claude API) before submit
  → Warning shown if interaction detected — doctor can override with note
  → Submit → prescription record created → patient notified
  → PDF generated → available in patient's /prescriptions page
  → Doctor can void/expire any active prescription
```

### 6.7 Chat Messaging Flow (GetStream Chat)

```
/messages
  → Channel list (one channel per patient relationship)
  → Channels auto-created when patient first books with this doctor
  → Unread count badge per channel
  → Select channel → full chat thread
  → Send: text, image, PDF (lab results, instructions)
  → Doctor can send prescription PDF directly in chat
  → Patient replies visible in real-time
  → Notification: browser push + in-app badge + email digest (configurable)
```

---

## 7. Component Architecture

### New Components to Create

```
src/components/dashboard/doctor/
├── DoctorDashboard.tsx                  (exists — refactor for real data + verification gate)
├── VerificationGate.tsx                 (locked dashboard wrapper)
├── VerificationStatusTracker.tsx        (step progress: upload → review → active)
├── TodayScheduleTimeline.tsx            (overview page widget)
├── PendingActionsPanel.tsx              (refill requests, review requests)
├── AIClinicalBriefCard.tsx              (Phase 5 — next patient summary)
└── DoctorStatsRow.tsx                   (appointments, patients, earnings, rating)

src/components/verification/
├── VerificationWizard.tsx               (multi-step container)
├── Step1ProfessionalInfo.tsx            (name, specialty, license, bio)
├── Step2DocumentUpload.tsx              (drag-drop uploader per document type)
├── Step3ReviewSubmit.tsx                (summary + declaration + submit)
├── DocumentUploadSlot.tsx               (individual file upload field with preview)
└── VerificationRejectionBanner.tsx      (shows rejection reason + re-submit CTA)

src/components/schedule/
├── WeeklyAvailabilityGrid.tsx           (clickable time slot grid)
├── AvailabilitySlot.tsx                 (individual slot: open/blocked/booked)
├── VacationBlockModal.tsx               (date range picker for unavailability)
└── RecurringScheduleForm.tsx            (set Mon–Fri recurring hours)

src/components/doctor-appointments/
├── AppointmentQueue.tsx                 (filtered tabs: today/upcoming/pending)
├── AppointmentQueueCard.tsx             (card with patient info + actions)
├── AppointmentDetailPanel.tsx           (full detail: patient history, records)
└── RescheduleModal.tsx                  (propose new time)

src/components/patients/
├── PatientList.tsx                      (all patients who booked with this doctor)
├── PatientCard.tsx                      (name, last visit, condition tags)
├── PatientTimeline.tsx                  (appointments, Rx, records in one view)
└── SharedHealthRecordViewer.tsx         (records patient shared with doctor)

src/components/prescriptions/
├── PrescriptionWriter.tsx               (medication autocomplete + fields)
├── DrugInteractionWarning.tsx           (AI-powered alert banner)
├── PrescriptionCard.tsx                 (issued Rx card with void/expire action)
├── PrescriptionPDFPreview.tsx           (generated PDF preview)
└── RefillReviewModal.tsx                (approve/deny refill request)

src/components/video/                    (shared with patient side)
├── VideoConsultationRoom.tsx            (GetStream Video SDK wrapper)
├── PreCallChecklist.tsx                 (camera/mic/connection check)
├── InCallControls.tsx                   (mute, camera, screen share, end)
├── InCallSidePanel.tsx                  (doctor-only: patient info, records, notes, chat)
├── ConsultationNotesForm.tsx            (post-call notes with AI suggestions)
└── RecordingConsentModal.tsx            (consent prompt before starting recording)

src/components/earnings/
├── EarningsSummaryCards.tsx             (total, pending, this month)
├── EarningsTable.tsx                    (per-consultation breakdown)
└── PayoutHistoryList.tsx                (past payout records)
```

### New API Routes to Create

```
src/app/api/
├── doctors/
│   ├── [id]/route.ts                   GET (public profile) / PATCH (update profile)
│   ├── [id]/availability/route.ts      GET (slots) / PUT (set recurring availability)
│   ├── [id]/blocks/route.ts            GET / POST / DELETE (vacation blocks)
│   └── [id]/reviews/route.ts           GET (reviews) / POST (doctor reply)
├── verification/
│   ├── route.ts                        POST (submit verification)
│   ├── [doctorId]/route.ts             GET (status) / PATCH (admin: approve/reject)
│   └── documents/route.ts              POST (upload document) / DELETE
├── consultations/
│   ├── route.ts                        GET (list) / POST (create)
│   └── [id]/
│       ├── route.ts                    GET (detail)
│       ├── notes/route.ts              POST / PATCH (consultation notes)
│       └── recording/route.ts          GET (signed URL for recording)
├── prescriptions/
│   ├── route.ts                        GET (list) / POST (issue)
│   └── [id]/
│       ├── route.ts                    GET / PATCH (void/expire)
│       └── refill/route.ts             GET (requests) / PATCH (approve/deny)
├── patients/
│   └── [patientId]/
│       ├── route.ts                    GET (patient summary for doctor)
│       └── records/route.ts            GET (records shared with this doctor)
├── video/
│   ├── token/route.ts                  GET (GetStream Video user token)
│   └── [callId]/route.ts              GET / DELETE (call management)
├── messages/
│   └── token/route.ts                  GET (GetStream Chat user token)
├── earnings/
│   └── route.ts                        GET (earnings history + summary)
└── ai/
    ├── clinical-brief/route.ts         GET (pre-consultation patient summary)
    ├── drug-interaction/route.ts       POST (check medication interactions)
    └── note-template/route.ts         POST (generate consultation note template)
```

---

## 8. GetStream Integration Architecture

Both doctor and patient use the **same GetStream account** (same API key). Users are identified by their `user.id` from the DB.

### Chat Channels
```
Channel ID format:  messaging-{doctorId}-{patientId}   (sorted, consistent)
Channel type:       "messaging"
Members:            [doctorUserId, patientUserId]
Created:            When patient first books appointment with doctor

Doctor token:       POST /api/messages/token  → server generates GetStream token for doctor
Patient token:      POST /api/messages/token  → server generates GetStream token for patient
```

### Video Calls
```
Call ID format:     appointment-{appointmentId}
Call type:          "default"  (GetStream built-in type with video + audio)
Created by:         Doctor or patient — whoever joins first creates the call
Members:            [doctorUserId, patientUserId]

Doctor token:       POST /api/video/token  → server generates GetStream Video token for doctor
Patient token:      POST /api/video/token  → server generates GetStream Video token for patient

Recording:          Stored in GetStream's S3 → URL saved in consultation_notes.recordingUrl
```

### Token Server Pattern
```typescript
// src/app/api/messages/token/route.ts  (shared Chat + Video token)
export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const client = new StreamChat(GET_STREAM_API_KEY, GET_STREAM_SECRET);
  const token = client.createToken(session.user.id);

  // Upsert user in GetStream
  await client.upsertUser({
    id: session.user.id,
    name: session.user.name,
    role: session.user.userType === "doctor" ? "doctor" : "patient",
  });

  return Response.json({ token, userId: session.user.id });
}
```

---

## 9. Doctor Verification — Admin Implementation

### New Admin Page
```
/dashboard/admin/verifications
  → Table: doctor name, email, specialty, submitted date, status
  → Filter: all / pending / under_review / verified / rejected
  → Sort: newest first

/dashboard/admin/verifications/[doctorId]
  → Doctor info header (name, email, specialty applied for)
  → Document viewer (each doc type with accepted/rejected per-doc actions)
  → License number lookup link (opens state/national registry in new tab)
  → Verification history log (who reviewed what, when)
  → Action panel:
      · [Approve] → modal: confirm → verified
      · [Request More Info] → textarea for specific ask → under_review
      · [Reject] → textarea for reason → rejected
  → All actions send email to doctor automatically
```

### Admin Email Templates

| Trigger | Subject | Content |
|---|---|---|
| Documents submitted | "Documents received — MediConnect" | Thank you, under review within 2 business days |
| Under review request | "Additional information needed" | Specific items requested by admin |
| Approved | "You're verified! Start seeing patients" | Badge activated, link to dashboard |
| Rejected | "Verification update — action required" | Reason, what to fix, re-submit link |

---

## 10. File Structure for New Pages

```
src/app/dashboard/doctor/
├── page.tsx                            (overview — real data + verification gate)
├── layout.tsx                          (breadcrumb + verification status check)
├── verify/
│   └── page.tsx                        (multi-step verification wizard)
├── schedule/
│   └── page.tsx                        (weekly availability grid)
├── appointments/
│   ├── page.tsx                        (queue with tabs)
│   └── [id]/page.tsx                   (appointment detail + actions)
├── patients/
│   ├── page.tsx                        (all patients list)
│   └── [patientId]/page.tsx            (patient timeline + records)
├── consultations/
│   ├── page.tsx                        (history list)
│   ├── [id]/page.tsx                   (consultation detail + notes)
│   └── [id]/room/page.tsx              (GetStream Video call room)
├── messages/
│   └── page.tsx                        (GetStream Chat — channels + thread)
├── prescriptions/
│   ├── page.tsx                        (issued Rx list)
│   └── new/page.tsx                    (prescription writer)
├── earnings/
│   └── page.tsx                        (earnings summary + history)
└── profile/
    └── page.tsx                        (public profile edit + settings)

src/app/dashboard/admin/
└── verifications/
    ├── page.tsx                        (verification queue list)
    └── [doctorId]/page.tsx             (document review + approval)
```

---

## 11. HIPAA Compliance (Doctor-Specific)

- [ ] Doctors only access records of patients who have an appointment/relationship with them
- [ ] Record of every patient record view logged in `audit_log` (doctorId, patientId, recordId, action, timestamp)
- [ ] Prescription write/void actions always logged
- [ ] Consultation recordings: patient consent captured and stored before recording starts
- [ ] Recordings deleted after configurable retention period (default 7 years per HIPAA)
- [ ] Doctor accounts suspended (not deleted) — all records preserved per retention policy
- [ ] BAA signed at account level during verification wizard Step 3
- [ ] Re-authentication (password prompt) required before accessing any prescription writing UI

---

## 12. Mobile Responsiveness Strategy

**Doctor-specific mobile adaptations:**
- Video consultation room: full-screen by default on mobile; controls in bottom bar
- Pre-call checklist: simplified 2-step flow (camera check → join)
- Schedule grid: horizontal scroll on mobile (days as columns), pinch-zoom friendly
- Appointment queue: card-based list (no table), swipe actions (confirm/cancel)
- Prescription writer: large touch targets for dosage spinners, medication search as full-screen modal
- Earnings page: summary cards on top, scrollable table below

---

## 13. AI Clinical Assistance Design

### Claude API Usage (claude-sonnet-4-6)

**Pre-Consultation Brief:**
```typescript
const prompt = `
You are a clinical assistant for a telemedicine platform.
Summarize this patient's history in 3-5 bullet points
for the doctor to review before a ${appointmentType} consultation.
Be concise and clinically relevant. Do not fabricate information.

Patient: ${patientAge}yo ${patientSex}
Reason for visit: ${reasonForVisit}
Last consultation: ${daysSinceLastConsultation} days ago
Active prescriptions: ${activePrescriptions}
Known conditions: ${conditions}
Recent lab flags: ${labFlags}

Return plain text bullet points only.
`;
```

**Drug Interaction Check:**
```typescript
const prompt = `
Check if there are any clinically significant drug interactions
between the following medications. Return JSON only.

Existing medications: ${existingMedications}
New medication: ${newMedication} ${dosage}

Return: { hasInteraction: boolean, severity: "mild" | "moderate" | "severe" | null, description: string | null }
`;
```

**Consultation Note Template:**
```typescript
const prompt = `
Generate a structured SOAP note template for a ${specialty} consultation.
Appointment type: ${appointmentType}
Chief complaint: ${chiefComplaint}
Pre-filled from AI brief: ${briefBullets}

Return structured JSON: { subjective, objective, assessment, plan }
with placeholder text the doctor can edit.
`;
```

---

## 14. Environment Variables Required

Add to `.env.local` (server-only):

```env
# GetStream (Chat + Video — same keys for both)
GET_STREAM_API_KEY=9ntrm93n37c7          # already present
GET_STREAM_SECRET=<secret>               # already present

# Document storage (verification docs + health records)
STORAGE_BUCKET=<S3 or Cloudflare R2 bucket>
STORAGE_ENDPOINT=<endpoint>
STORAGE_ACCESS_KEY=<key>
STORAGE_SECRET_KEY=<secret>

# AI (Claude API — shared with patient insights)
ANTHROPIC_API_KEY=<key>

# Email (for verification notifications)
EMAIL_FROM=noreply@mediconnect.com
RESEND_API_KEY=<key>                     # or use SendGrid/Nodemailer

# Encryption key for uploaded documents
VERIFICATION_DOC_ENCRYPTION_KEY=<32-byte hex>
```

---

## 15. Success Metrics

| Metric | Target |
|---|---|
| Doctor verification approval turnaround | < 2 business days |
| Verification form completion rate | > 75% of started |
| Video call connection success rate | > 98% |
| Video call quality drop rate | < 2% |
| Chat message delivery latency | < 500ms |
| Prescription write-to-PDF time | < 2s |
| AI clinical brief generation time | < 3s |
| Mobile dashboard usability (Lighthouse) | > 90 |
| HIPAA audit log coverage | 100% of PHI access events |
| Doctor profile to first booking conversion | > 60% (verified doctors) |

---

## 16. Development Priorities (Ordered Backlog)

1. **DB schema migration** — `doctor_profiles`, `doctor_verification_documents`, `patient_doctor_relationships`
2. **Verification wizard** — `/dashboard/doctor/verify` (Step 1→3 with document upload)
3. **Dashboard gating** — Locked/unlocked state based on `verificationStatus`
4. **Admin verification queue** — `/dashboard/admin/verifications` review + approve/reject
5. **Email notifications** — Verification status change emails (Resend/SendGrid)
6. **Schedule page** — Weekly availability grid + vacation blocks
7. **Appointment queue** — List, accept/decline, detail view
8. **GetStream Chat** — `/dashboard/doctor/messages` (mirrors patient messaging)
9. **GetStream Video** — `/dashboard/doctor/consultations/[id]/room`
10. **Patient management** — Patient list + timeline + shared records
11. **Prescription writer** — Medication autocomplete + AI drug interaction check
12. **AI clinical brief** — Pre-consultation patient summary
13. **Earnings page** — Revenue visibility
14. **HIPAA hardening** — Audit logs, recording consent, re-auth for Rx
15. **Mobile polish** — Responsive audit of all doctor pages

---

*This plan is scoped to the doctor-facing dashboard and verification pipeline. See `patient.md` for the patient dashboard. See admin section in this doc for verification review UI. Review and update at the start of each phase.*
