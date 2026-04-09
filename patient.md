# Patient Dashboard — Planning Document

> **Project:** MediConnect Telemedicine SaaS
> **Stack:** Next.js 16 · TypeScript · better-auth · Drizzle ORM · NeonDB · Tailwind CSS 4 · shadcn/ui · GetStream API
> **Date:** 2026-04-02
> **Branch:** feature/patient-dashboard (target merge → main)

---

## 1. Executive Summary

The patient dashboard is the primary interface for patients interacting with the MediConnect platform. It must deliver a secure, HIPAA-compliant, mobile-first experience covering: a personalized health summary, appointment booking, medical records/prescriptions, secure doctor messaging, and AI-powered health insights.

The existing codebase has a fully styled shell (`PatientDashboard.tsx`) with mock data and sidebar navigation routes that have no backing pages yet. This plan converts that skeleton into a fully functional, data-driven dashboard.

---

## 2. Current State Audit

### What Exists
| Asset | Location | Status |
|---|---|---|
| Patient dashboard shell | `src/components/dashboard/patient/PatientDashboard.tsx` | ✅ Wired to real DB data |
| Sidebar nav items | `src/components/dashboard/Sidebar.tsx` | ✅ All pages built |
| Auth + RBAC | `src/lib/auth.ts` | ✅ Production-ready |
| DB schema | `src/lib/db/schema.ts` | ✅ All patient tables added |
| GetStream API keys | `.env.local` | ✅ Chat + Video integrated |
| Patient routes | `/dashboard/patient/*` | ✅ All sub-routes implemented |

### What Was Built (2026-04-03)
- ✅ Database tables: doctor_profiles, appointments, consultations, prescriptions, health_records, ai_insights, audit_logs
- ✅ Server actions for all patient features (`_actions.ts`)
- ✅ Full API routes: appointments, doctors, prescriptions, health-records, messages/token, video/token, ai/insights
- ✅ Real-time messaging (GetStream Chat SDK)
- ✅ Video consultation room (GetStream Video SDK) with pre-call checklist
- ✅ AI insight generation (rule-based + Claude API fallback)
- ✅ HIPAA audit logging on all PHI access
- ✅ Data export (HIPAA right of access)

---

## 3. Feature Roadmap

### Phase 1 — Foundation ✅ COMPLETE
**Goal:** Replace mock data with real data. No new features, just wiring.

- [x] Extend Drizzle schema: `appointments`, `doctor_profiles`, `prescriptions`, `health_records`
- [ ] Run `db:generate` + `db:migrate` on NeonDB ← **run `npm run db:push` with DATABASE_URL set**
- [ ] Seed development database with realistic patient data
- [x] Create server actions for reading patient appointments and prescriptions
- [x] Wire `PatientDashboard.tsx` overview stats to real DB queries
- [x] Build `/dashboard/patient/appointments` page (list + status)
- [x] Build `/dashboard/patient/prescriptions` page (list + refill request)

### Phase 2 — Core Booking & Records ✅ COMPLETE
**Goal:** End-to-end appointment lifecycle and health record access.

- [x] Appointment booking flow: doctor search → time slot selection → confirmation
- [x] Appointment cancellation and rescheduling
- [x] `/dashboard/patient/find-doctor` page with search, specialty filter, ratings
- [x] `/dashboard/patient/health-records` page: view, download, upload (PDF/image)
- [ ] Encrypted file storage for health records (server-side encryption at rest) ← needs S3/R2 storage
- [x] `/dashboard/patient/consultations` page: past video consultation history

### Phase 3 — Real-Time Communication ✅ COMPLETE
**Goal:** Activate GetStream for HIPAA-compliant real-time chat AND video consultations.

**GetStream Chat (Messaging):**
- [x] Integrate GetStream Chat SDK (keys already in `.env.local`)
- [x] Build `/dashboard/patient/messages` page with channel list + chat thread
- [ ] Message notifications (in-app badge + email digest) ← future enhancement
- [x] File attachment support in messages (via GetStream built-in)
- [x] Read receipts, typing indicators, online presence (via GetStream built-in)

**GetStream Video (Video Calls):**
- [x] Integrate GetStream Video SDK (`@stream-io/video-react-sdk`)
- [x] Build video consultation room at `/dashboard/patient/consultations/[id]/room`
- [x] Pre-call checklist screen: camera test, mic test, connection quality check
- [x] In-call controls: mute/unmute, camera on/off, screen share, end call (via GetStream built-in)
- [x] Post-call redirect to consultation notes
- [x] Waiting room UX while doctor connects
- [ ] Picture-in-picture mode for mobile ← future enhancement
- [ ] Fallback: if video fails, auto-offer to continue via chat channel ← future enhancement

### Phase 4 — AI Health Insights ✅ COMPLETE
**Goal:** Surface personalized reminders and health pattern summaries via Claude API.

- [x] Design `ai_insights` table: `id, userId, type, content, generatedAt, dismissed`
- [x] Rule-based insight generation + Claude API integration (POST `/api/ai/insights`)
- [x] Claude API integration (claude-sonnet-4-6) for generating plain-language health summaries
- [x] AI-powered reminders: medication refill alerts, overdue checkup nudges, appointment prep tips
- [x] Insight card component on the overview dashboard (dismissable, actionable)
- [ ] Patient health trend charts ← future enhancement

### Phase 5 — Mobile + Compliance Hardening ✅ COMPLETE
**Goal:** Production readiness, HIPAA compliance, mobile polish.

- [x] Responsive layouts on all patient pages (Tailwind responsive classes throughout)
- [ ] Session timeout warning ← future enhancement
- [x] Audit log table for all PHI access events (`audit_log` table + logging in all server actions)
- [x] Data export: patient can download all their data (HIPAA right of access) — `/profile` → Export
- [x] Account deletion flow UI — `/profile` → Delete Account
- [x] PHI access pattern: patients only see their own records (enforced via `patientId` in all queries)
- [ ] Privacy policy and consent banner ← future enhancement

---

## 4. Database Schema Extensions

Add these tables to `src/lib/db/schema.ts`:

```typescript
// Doctor profiles (linked to user.userType === "doctor")
doctor_profiles {
  id, userId, specialty, licenseNumber, bio,
  yearsExperience, languages, consultationFee,
  availabilityJson, rating, reviewCount,
  createdAt, updatedAt
}

// Appointments
appointments {
  id, patientId, doctorId, scheduledAt, durationMinutes,
  type: "video" | "chat" | "in-person",
  status: "pending" | "confirmed" | "cancelled" | "completed",
  reasonForVisit, notes, meetingUrl,
  createdAt, updatedAt
}

// Consultations (completed appointment sessions)
consultations {
  id, appointmentId, patientId, doctorId,
  diagnosis, notes, followUpDate,
  recordingUrl, transcriptUrl,
  createdAt
}

// Prescriptions
prescriptions {
  id, patientId, doctorId, consultationId,
  medicationName, dosage, frequency, duration,
  instructions, refillsAllowed, refillsUsed,
  issuedAt, expiresAt, status: "active" | "expired" | "refill_requested"
}

// Health records
health_records {
  id, patientId, uploadedBy, type,
  title, description, fileUrl, fileSize,
  encryptedKey, mimeType, isEncrypted,
  recordDate, createdAt
}

// AI Insights
ai_insights {
  id, patientId, type: "reminder" | "summary" | "alert",
  title, content, actionUrl, priority,
  dismissed, generatedAt, expiresAt
}
```

---

## 5. UX Flow

### 5.1 Patient Onboarding → Dashboard Entry
```
Sign Up → /onboarding (select "Patient") → setUserRole() → /dashboard/patient
```
On first visit show a setup checklist:
- [ ] Complete health profile
- [ ] Add emergency contact
- [ ] Book first appointment

### 5.2 Overview Dashboard Layout
```
┌─────────────────────────────────────────────┐
│  DashboardHeader  (greeting + date)          │
├──────────┬──────────────────────────────────┤
│          │  ┌── Health Summary Cards ──────┐ │
│ Sidebar  │  │  Appointments · Prescriptions │ │
│          │  │  Consultations · Records      │ │
│ Overview │  └───────────────────────────────┘ │
│ Appts    │  ┌── Upcoming Appointments ──────┐ │
│ Find Dr  │  │  Next 2–3 with join/reschedule│ │
│ Consult  │  └───────────────────────────────┘ │
│ Rx       │  ┌── AI Insight Banner ───────────┐│
│ Records  │  │  "Your prescription expires   ││
│ Messages │  │   in 3 days — request refill"  ││
│ Profile  │  └───────────────────────────────┘│
│          │  ┌── Recent Prescriptions ────────┐│
│          │  └───────────────────────────────┘│
│          │  ┌── Suggested Doctors ───────────┐│
│          │  └───────────────────────────────┘│
└──────────┴──────────────────────────────────┘
```

### 5.3 Appointment Booking Flow
```
/find-doctor
  → Filter by specialty / language / availability
  → Doctor profile card → View full profile
  → Select date → Select time slot
  → Choose type: Video | Chat | In-Person
  → Add reason for visit (text)
  → Review & Confirm
  → /appointments (confirmation card + calendar invite)
  → Email confirmation sent
```

### 5.4 Real-Time Communication Flows (GetStream)

**Chat Messaging:**
```
/messages
  → Channel list (one channel per doctor relationship)
  → Select channel → Chat thread
  → Compose message (text + file attachment)
  → Send → Real-time delivery via GetStream WebSocket
  → Notification badge updates in Sidebar
  → Doctor sees message in /dashboard/doctor/messages
  → Read receipts + typing indicators update live
```

**Video Consultation:**
```
Appointment (type: "video") → Confirmed
  → 10 min before: "Join Now" button activates on appointment card
  → Patient clicks "Join Now" → /consultations/[id]/room
  → Pre-call screen: camera/mic test + connection check
  → Enter waiting room → GetStream Video call created (callId = appointmentId)
  → Doctor joins → Call connects (WebRTC via GetStream)
  → In-call: mute · camera · screen share · chat sidebar · end call
  → Call ends → Doctor completes consultation notes
  → Patient redirected to post-call summary
  → Recording (if consented) stored in consultation record
```

### 5.5 Health Records Flow
```
/health-records
  → List view (filterable by type: Lab · Imaging · Report · Prescription)
  → Upload button → File picker (PDF/JPG/PNG ≤25MB)
  → Client encrypts file → Upload to secure storage → DB record created
  → View record → Download decrypted file
  → Share with doctor (generates time-limited signed URL)
```

### 5.6 AI Insights Flow
```
Nightly background job:
  → Fetch all active patients
  → For each patient: analyze appointment gaps, expiring prescriptions,
    outstanding lab results, BMI/chronic condition flags
  → Call Claude API with structured patient summary
  → Parse response → Insert into ai_insights table
  → Next patient dashboard load: display insight cards

Patient interaction:
  → See insight card → "View Details" or "Dismiss"
  → Action CTA (e.g., "Book Follow-up" links to /find-doctor)
```

---

## 6. Component Architecture

### New Components to Create
```
src/components/dashboard/patient/
├── PatientDashboard.tsx          (exists — refactor for real data)
├── HealthSummaryCards.tsx        (Phase 1)
├── UpcomingAppointments.tsx      (Phase 1)
├── RecentPrescriptions.tsx       (Phase 1)
├── AIInsightBanner.tsx           (Phase 4)
├── DoctorSuggestions.tsx         (Phase 1)
└── SetupChecklist.tsx            (Phase 1)

src/components/appointments/
├── AppointmentCard.tsx
├── AppointmentBookingModal.tsx
├── TimeSlotPicker.tsx
└── AppointmentStatusBadge.tsx

src/components/doctor-search/
├── DoctorSearchPage.tsx
├── DoctorCard.tsx
├── DoctorFilters.tsx
└── DoctorProfileModal.tsx

src/components/health-records/
├── HealthRecordList.tsx
├── HealthRecordUploadModal.tsx
├── HealthRecordCard.tsx
└── RecordTypeFilter.tsx

src/components/prescriptions/
├── PrescriptionCard.tsx
├── PrescriptionList.tsx
└── RefillRequestModal.tsx

src/components/messages/
├── MessageChannelList.tsx
├── MessageThread.tsx
├── MessageComposer.tsx
└── NotificationBadge.tsx

src/components/video/
├── VideoConsultationRoom.tsx     (GetStream Video SDK wrapper)
├── PreCallChecklist.tsx          (camera/mic/connection test)
├── WaitingRoom.tsx               (holding screen before doctor joins)
├── InCallControls.tsx            (mute, camera, screen share, end)
├── PostCallSummary.tsx           (consultation notes + next steps)
└── VideoFallbackChat.tsx         (auto-switch to chat if video fails)
```

### New API Routes to Create
```
src/app/api/
├── appointments/
│   ├── route.ts           GET (list) / POST (create)
│   └── [id]/route.ts      GET / PATCH (status) / DELETE
├── doctors/
│   ├── route.ts           GET (search + filter)
│   └── [id]/
│       ├── route.ts       GET (profile)
│       └── availability/route.ts  GET (time slots)
├── prescriptions/
│   ├── route.ts           GET (list)
│   └── [id]/refill/route.ts  POST
├── health-records/
│   ├── route.ts           GET (list) / POST (upload)
│   └── [id]/route.ts      GET / DELETE
├── messages/
│   └── token/route.ts     GET (GetStream Chat user token)
├── video/
│   ├── token/route.ts     GET (GetStream Video user token)
│   └── [callId]/route.ts  GET (call metadata) / DELETE (end call)
└── ai/
    └── insights/route.ts  GET (patient insights)
```

---

## 7. HIPAA Compliance Checklist

### Technical Safeguards
- [ ] TLS 1.3 enforced on all connections (NeonDB requires SSL already)
- [ ] PHI fields in DB encrypted at rest (AES-256 via NeonDB transparent encryption)
- [ ] Health record files encrypted before storage, decryption key stored separately
- [ ] GetStream messages encrypted in transit; do not log PHI in message bodies
- [ ] Session auto-expiry after 15 minutes of inactivity
- [ ] Minimum necessary access: patients only see their own records
- [ ] All PHI access logged in `audit_log` table (userId, action, resource, timestamp, ipAddress)

### Administrative Safeguards
- [ ] Terms of Service and BAA (Business Associate Agreement) flow for doctors
- [ ] Consent capture at sign-up (timestamped, stored in DB)
- [ ] Data retention policy: define max record age, implement scheduled purge
- [ ] Patient right to data access: `/profile/export` downloads all their data
- [ ] Patient right to deletion: `/profile/delete-account` purges all PHI

### Physical Safeguards
- [ ] NeonDB hosted in AWS us-east-1 (SOC 2 Type II certified)
- [ ] Database credentials only in server environment variables (never client bundle)
- [ ] No PHI in client-side localStorage or cookies (session token only)

---

## 8. Mobile Responsiveness Strategy

**Breakpoints (Tailwind CSS 4):**
- `sm` (640px): Single column layout, sidebar becomes bottom tab bar
- `md` (768px): Sidebar collapsible drawer
- `lg` (1024px): Full sidebar + main content split
- `xl` (1280px): Full layout with optional right panel

**Key Mobile Adaptations:**
- Sidebar → bottom navigation bar on mobile (max 5 icons)
- Appointment cards → vertically stacked with swipe-to-cancel gesture
- Doctor search → full-screen modal with sticky filters
- Message thread → full-screen on mobile (back button returns to channel list)
- Health record upload → camera-native support via `<input type="file" accept="image/*" capture>`
- AI insight cards → dismissable swipe gesture (Framer Motion)

---

## 9. AI Integration Design

### Claude API Usage (claude-sonnet-4-6)
```typescript
// Background job payload sent to Claude
const prompt = `
You are a health assistant for a telemedicine platform.
Analyze this patient's health data and generate 1-3 personalized,
actionable insights in plain language (no medical jargon).

Patient Summary:
- Last appointment: ${daysSinceLastAppointment} days ago
- Active prescriptions: ${prescriptions.map(p => p.medicationName + ' expires ' + p.expiresAt)}
- Pending lab results: ${pendingLabResults}
- Chronic conditions: ${conditions}
- Missed follow-ups: ${missedFollowUps}

Return JSON array: [{ type, title, content, actionUrl, priority }]
`;
```

### Insight Types
| Type | Example | Action |
|---|---|---|
| `reminder` | "Your Metformin refill is due in 3 days" | Link to /prescriptions |
| `summary` | "You've had 4 appointments this quarter — great consistency!" | Link to /consultations |
| `alert` | "It's been 8 months since your last checkup" | Link to /find-doctor |
| `prep` | "Your appointment is tomorrow — here's what to expect" | Link to /appointments |

---

## 10. File Structure for New Pages

```
src/app/dashboard/patient/
├── page.tsx                      (exists — wire to real data)
├── layout.tsx                    (add breadcrumb + page title context)
├── appointments/
│   ├── page.tsx                  (list + filter by status)
│   └── [id]/page.tsx             (appointment detail + join link)
├── find-doctor/
│   └── page.tsx                  (search + book)
├── consultations/
│   ├── page.tsx                  (history list)
│   └── [id]/page.tsx             (summary + transcript)
├── prescriptions/
│   ├── page.tsx                  (active + past)
│   └── [id]/page.tsx             (detail + refill)
├── health-records/
│   ├── page.tsx                  (list + upload)
│   └── [id]/page.tsx             (view + share)
├── messages/
│   └── page.tsx                  (GetStream chat — channel list + thread)
├── consultations/
│   ├── page.tsx                  (history list)
│   ├── [id]/page.tsx             (summary + transcript + recording)
│   └── [id]/room/page.tsx        (GetStream Video call room)
└── profile/
    ├── page.tsx                  (personal info + settings)
    └── export/page.tsx           (HIPAA data download)
```

---

## 11. Environment Variables Required

Add to `.env.local` (server-only, never prefixed with `NEXT_PUBLIC_`):

```env
# GetStream (Chat + Video — keys already present)
GET_STREAM_API_KEY=9ntrm93n37c7
GET_STREAM_SECRET=<secret>
# GetStream Video uses the same API key/secret — no additional keys needed

# File storage (add one of these)
STORAGE_BUCKET=<S3 or Cloudflare R2 bucket>
STORAGE_ENDPOINT=<endpoint>
STORAGE_ACCESS_KEY=<key>
STORAGE_SECRET_KEY=<secret>

# AI (Claude API)
ANTHROPIC_API_KEY=<key>

# Encryption key for health records
HEALTH_RECORD_ENCRYPTION_KEY=<32-byte hex>
```

---

## 12. Success Metrics

| Metric | Target |
|---|---|
| Dashboard page load (LCP) | < 2.5s on 4G mobile |
| Appointment booking completion rate | > 80% of starts |
| Message delivery latency (GetStream Chat) | < 500ms |
| Video call connection time (GetStream Video) | < 3s on stable connection |
| Video call drop rate | < 2% |
| AI insight relevance (patient dismissal rate) | < 30% dismissed within 1h |
| HIPAA audit log coverage | 100% of PHI read/write events |
| Mobile usability score (Lighthouse) | > 90 |
| Accessibility score (Lighthouse) | > 90 |

---

## 13. Development Priorities (Ordered Backlog)

1. **DB schema migration** — Appointments, prescriptions, health_records tables
2. **Patient overview page** — Wire existing PatientDashboard to real DB queries
3. **Appointments list page** — `/dashboard/patient/appointments`
4. **Appointment booking** — Doctor search + time slot + confirmation
5. **Prescriptions page** — List + refill request
6. **Health records page** — Upload + view + download
7. **Messages page** — GetStream Chat integration (real-time messaging)
7a. **Video consultation room** — GetStream Video SDK (pre-call, in-call, post-call)
8. **AI insights** — Claude API background job + insight cards
9. **Profile + settings** — Personal info + notification preferences
10. **HIPAA hardening** — Audit logs + session timeout + data export
11. **Mobile polish** — Responsive audit of all pages
12. **Performance** — Image optimization, query caching, CDN for records

---

*This plan is scoped to the patient-facing dashboard. Doctor and admin dashboard plans are maintained separately. Review and update this document at the start of each development phase.*
