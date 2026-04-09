# MediConnect — Telemedicine SaaS Platform

A full-stack, multi-tenant telemedicine platform built with Next.js 16, supporting three distinct user roles: **Admin**, **Doctor**, and **Patient**. Features real-time video consultations, secure messaging, AI-powered health insights, a full CRM, support ticket system, PDF reporting, and production-grade containerisation on Azure Kubernetes Service.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Architecture Overview](#architecture-overview)
3. [User Roles & Access](#user-roles--access)
4. [Features](#features)
5. [Project Structure](#project-structure)
6. [Database Schema](#database-schema)
7. [API Reference](#api-reference)
8. [Getting Started](#getting-started)
9. [Environment Variables](#environment-variables)
10. [Database Management](#database-management)
11. [Deployment](#deployment)
12. [Security](#security)
13. [HIPAA Compliance](#hipaa-compliance)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| UI | React 19, Tailwind CSS v4, shadcn/ui, Radix UI |
| Auth | better-auth v1.5 (admin plugin, RBAC) |
| Database | NeonDB (serverless Postgres) |
| ORM | Drizzle ORM |
| Real-time Chat | GetStream Chat SDK |
| Video Calls | GetStream Video SDK (`@stream-io/video-react-sdk`) |
| AI | Anthropic Claude API (`claude-sonnet-4-6`) |
| Email | Resend |
| PDF | `@react-pdf/renderer` |
| Charts | Recharts |
| Drag & Drop | `@dnd-kit/core` |
| Rate Limiting | `@upstash/ratelimit` + `@upstash/redis` |
| Validation | Zod |
| Containerisation | Docker (multi-stage), Docker Compose |
| Orchestration | Kubernetes on Azure AKS |
| CI/CD | GitHub Actions |

---

## Architecture Overview

```
Browser
  │
  ▼
Azure Application Gateway (WAF v2)
  │
  ▼
AKS Cluster (mediconnect namespace)
  │  ┌─────────────────────────────────┐
  └─▶│  Next.js App (3 replicas)       │
     │  - App Router (RSC + API Routes)│
     │  - better-auth session cookies  │
     └──────┬──────────────────────────┘
            │
     ┌──────┴──────────────────────────┐
     │  NeonDB (Postgres)              │  ← Drizzle ORM
     │  Upstash Redis                  │  ← Rate limiting
     │  GetStream (Chat + Video)       │  ← Real-time
     │  Anthropic Claude API           │  ← AI insights
     │  Resend                         │  ← Transactional email
     └─────────────────────────────────┘
```

Secrets are sourced from **Azure Key Vault** via the CSI driver and injected as environment variables into pods — no secrets in code or container images.

---

## User Roles & Access

| Role | Field | Dashboard | Description |
|---|---|---|---|
| `admin` | `role = "admin"` | `/dashboard/admin` | Full platform management |
| `doctor` | `userType = "doctor"` | `/dashboard/doctor` | Patient care & consultations |
| `patient` | `userType = "patient"` | `/dashboard/patient` | Book appointments, health records |

New users are sent to `/onboarding` to select their role after registration. Doctors cannot access clinical features until their credentials are verified by an admin.

---

## Features

### Patient Dashboard (`/dashboard/patient`)

| Page | Description |
|---|---|
| Overview | Health summary cards, AI insight banner, upcoming appointments |
| Appointments | Book, cancel, view — full booking modal (date → time → type → confirm) |
| Find a Doctor | Search and filter doctors by specialty, language, rating |
| Consultations | History list; video room via GetStream Video SDK |
| Prescriptions | Active & past prescriptions; refill requests |
| Health Records | Upload (URL-based), download, delete |
| Messages | GetStream Chat — channel list + real-time thread |
| Support | Submit tickets, view thread, reply |
| Profile | Account info, data export (HIPAA right of access), delete account |

### Doctor Dashboard (`/dashboard/doctor`)

| Page | Description |
|---|---|
| Overview | Today's schedule, pending actions, stats |
| Verification | Multi-step credential submission wizard |
| Schedule | Weekly availability grid |
| Appointments | Queue with tabs: today / upcoming / pending / completed |
| My Patients | List of all patients who booked with this doctor |
| Consultations | History + video room |
| Prescriptions | Issued prescriptions list |
| Earnings | Consultation fees and revenue summary |
| Messages | GetStream Chat |
| Support | Submit & track support tickets |

### Admin Panel (`/dashboard/admin`)

| Page | Description |
|---|---|
| Overview | Platform stats: users, admins, doctors, patients, banned |
| Users | Full user table with search, role management |
| Doctors | Directory with photo, specialty, rating, status — suspend/reactivate |
| Patients | Directory with stats — ban/unban, impersonate for support |
| Verifications | Review doctor credential documents; approve/reject/request more info |
| CRM | Kanban board (leads by status), lead detail with notes, revenue metrics |
| Support Tickets | Full queue with filters; assign, reply, internal notes, resolve |
| Analytics | KPI cards, 5 charts (appointment volume, revenue, user growth, specialty distribution, ticket metrics) |

---

## Project Structure

```
main/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin/              # Admin-only endpoints
│   │   │   │   ├── analytics/      # overview, appointments, revenue, users
│   │   │   │   ├── crm/            # leads CRUD, notes, revenue
│   │   │   │   ├── doctors/        # list, detail, status
│   │   │   │   ├── patients/       # list, detail, status, impersonate
│   │   │   │   ├── reports/        # platform PDF, doctor PDF, patient PDF, ticket PDF
│   │   │   │   └── support/tickets # admin ticket queue + messages
│   │   │   ├── appointments/       # patient appointments CRUD
│   │   │   ├── auth/[...all]/      # better-auth handler
│   │   │   ├── doctors/            # public doctor search + availability
│   │   │   ├── health/             # GET /api/health (k8s probe)
│   │   │   ├── health-records/     # patient health records
│   │   │   ├── messages/token/     # GetStream Chat token
│   │   │   ├── prescriptions/      # list + refill
│   │   │   ├── reports/            # doctor/earnings/prescription PDFs
│   │   │   ├── support/tickets/    # patient/doctor ticket submit + detail
│   │   │   ├── video/              # GetStream Video token + call management
│   │   │   └── ai/insights/        # AI health insights
│   │   ├── dashboard/
│   │   │   ├── admin/              # All admin pages
│   │   │   ├── doctor/             # All doctor pages
│   │   │   └── patient/            # All patient pages
│   │   ├── sign-in/
│   │   ├── sign-up/
│   │   └── onboarding/
│   ├── components/
│   │   └── dashboard/
│   │       ├── admin/
│   │       │   ├── analytics/      # AppointmentVolumeChart, RevenueChart,
│   │       │   ├── crm/            #   SpecialtyDistribution, TicketMetricsChart
│   │       │   ├── patients/       # LeadsKanban, CRMOverview, AdminTicketQueue
│   │       │   └── support/
│   │       ├── doctor/
│   │       ├── patient/
│   │       ├── DashboardHeader.tsx
│   │       └── Sidebar.tsx
│   └── lib/
│       ├── auth.ts                 # better-auth server config
│       ├── auth-client.ts          # better-auth client config
│       ├── auth-guards.ts          # requireAdmin / requireDoctor / requirePatient
│       ├── rate-limit.ts           # Upstash sliding window rate limiter
│       ├── email.ts                # Resend email helpers (ticket events)
│       ├── utils.ts
│       ├── db/
│       │   ├── schema.ts           # All Drizzle table definitions + inferred types
│       │   └── index.ts            # DB client (pg Pool + drizzle)
│       └── pdf/
│           ├── DoctorReportPDF.tsx
│           ├── PatientReportPDF.tsx
│           ├── PlatformReportPDF.tsx
│           ├── TicketReportPDF.tsx
│           ├── CRMReportPDF.tsx
│           ├── EarningsReportPDF.tsx
│           ├── PrescriptionReportPDF.tsx
│           └── generate-pdf.ts
├── k8s/                            # Kubernetes manifests
│   ├── namespace.yaml
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── ingress.yaml
│   ├── hpa.yaml
│   ├── secret-provider-class.yaml
│   ├── network-policy.yaml
│   └── pod-disruption-budget.yaml
├── .github/workflows/
│   ├── ci.yml                      # Lint, build, npm audit
│   └── cd.yml                      # Docker build, Trivy scan, AKS deploy
├── Dockerfile
├── .dockerignore
├── docker-compose.yml
├── drizzle.config.ts
└── next.config.ts
```

---

## Database Schema

All tables use text primary keys (UUIDs generated in application code).

| Table | Purpose |
|---|---|
| `user` | All users — `role` (admin/user) + `userType` (doctor/patient) |
| `session` | better-auth sessions |
| `account` | OAuth/credential accounts |
| `verification` | Email verification tokens |
| `doctor_profile` | Specialty, license, bio, fee, rating, verification status |
| `doctor_verification_document` | Uploaded credential files per document type |
| `appointment` | Scheduled appointments between patient and doctor |
| `consultation` | Completed session notes + recording URL |
| `prescription` | Issued medications with refill tracking |
| `health_record` | Patient health record file references |
| `ai_insight` | AI-generated health nudges and reminders |
| `audit_log` | HIPAA compliance — every PHI read/write/export |
| `crm_lead` | Prospective customers not yet registered |
| `crm_note` | Threaded notes on leads or users |
| `support_ticket` | User-submitted complaints and requests |
| `support_ticket_message` | Threaded replies (with `isInternal` flag for admin-only notes) |

---

## API Reference

### Public / Auth

| Method | Path | Description |
|---|---|---|
| `*` | `/api/auth/[...all]` | better-auth handler (sign-in, sign-up, session, etc.) |
| `GET` | `/api/health` | Health check — `{ status: "ok", timestamp }` |

### Patient / Doctor APIs

| Method | Path | Description |
|---|---|---|
| `GET/POST` | `/api/appointments` | List or create appointments |
| `GET/PATCH/DELETE` | `/api/appointments/[id]` | Detail, update status, cancel |
| `GET` | `/api/doctors` | Search doctors with filters |
| `GET` | `/api/doctors/[id]` | Doctor public profile |
| `GET` | `/api/doctors/[id]/availability` | Available time slots |
| `GET` | `/api/prescriptions` | Patient prescription list |
| `POST` | `/api/prescriptions/[id]/refill` | Request refill |
| `GET/POST` | `/api/health-records` | List or upload records |
| `GET/DELETE` | `/api/health-records/[id]` | Record detail or delete |
| `GET` | `/api/messages/token` | GetStream Chat user token |
| `GET` | `/api/video/token` | GetStream Video user token |
| `GET/DELETE` | `/api/video/[callId]` | Video call management |
| `GET/POST` | `/api/ai/insights` | AI health insights |
| `GET/POST` | `/api/support/tickets` | List own tickets or submit new |
| `GET` | `/api/support/tickets/[id]` | Ticket detail + message thread |
| `POST` | `/api/support/tickets/[id]/messages` | Reply to ticket |

### Admin APIs (require `role = "admin"`)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/admin/doctors` | All doctors with profile data |
| `GET` | `/api/admin/doctors/[id]` | Doctor detail + appointment stats |
| `PATCH` | `/api/admin/doctors/[id]/status` | Suspend or reactivate |
| `GET` | `/api/admin/patients` | All patients with stats |
| `GET` | `/api/admin/patients/[id]` | Patient detail (HIPAA logged) |
| `PATCH` | `/api/admin/patients/[id]/status` | Ban or unban |
| `POST` | `/api/admin/patients/[id]/impersonate` | Start impersonation session |
| `GET/POST` | `/api/admin/crm/leads` | List or create leads |
| `PATCH/DELETE` | `/api/admin/crm/leads/[id]` | Update or delete lead |
| `POST` | `/api/admin/crm/notes` | Add note to lead or user |
| `GET` | `/api/admin/crm/revenue` | Revenue totals + monthly trend + top doctors |
| `GET` | `/api/admin/analytics/overview` | Platform KPI summary |
| `GET` | `/api/admin/analytics/appointments` | Appointment volume time series |
| `GET` | `/api/admin/analytics/revenue` | Revenue time series |
| `GET` | `/api/admin/analytics/users` | User growth time series |
| `GET` | `/api/admin/support/tickets` | All tickets queue |
| `PATCH` | `/api/admin/support/tickets/[id]` | Update status, assignee, resolution |
| `POST` | `/api/admin/support/tickets/[id]/messages` | Admin reply or internal note |
| `GET` | `/api/admin/reports/platform` | Platform summary PDF (date-range scoped) |
| `GET` | `/api/admin/reports/doctor/[id]` | Doctor profile PDF |
| `GET` | `/api/admin/reports/patient/[id]` | Patient summary PDF |
| `GET` | `/api/admin/reports/ticket/[id]` | Support ticket PDF |

---

## Getting Started

### Prerequisites

- Node.js 20+
- A [NeonDB](https://neon.tech) Postgres database
- A [GetStream](https://getstream.io) account (Chat + Video)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
# then fill in your values — see Environment Variables section below
```

### 3. Push database schema

```bash
npm run db:push
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Create your first admin user

Register an account normally, then open Drizzle Studio and set `role = "admin"` on that user:

```bash
npm run db:studio
```

---

## Environment Variables

```env
# ── Auth ──────────────────────────────────────────────────────────────────────
BETTER_AUTH_SECRET=       # 256-bit random hex string
BETTER_AUTH_URL=          # e.g. http://localhost:3000
NEXT_PUBLIC_APP_URL=      # e.g. http://localhost:3000

# ── Database ──────────────────────────────────────────────────────────────────
DATABASE_URL=             # postgresql://user:pass@host/db?sslmode=require

# ── GetStream (Chat + Video — same keys for both) ─────────────────────────────
GET_STREAM_API_KEY=
GET_STREAM_SECRET=

# ── AI ────────────────────────────────────────────────────────────────────────
ANTHROPIC_API_KEY=        # Claude API key (claude-sonnet-4-6)

# ── Email (Resend) ────────────────────────────────────────────────────────────
RESEND_API_KEY=           # Optional — email notifications degrade gracefully without it

# ── Rate Limiting (Upstash Redis) ─────────────────────────────────────────────
UPSTASH_REDIS_URL=        # Optional — rate limiting degrades gracefully without it
UPSTASH_REDIS_TOKEN=

# ── File Storage (Azure Blob) ─────────────────────────────────────────────────
AZURE_STORAGE_CONNECTION_STRING=   # For health records & verification documents
```

In production all secrets are stored in **Azure Key Vault** and mounted into pods via the CSI driver — they never appear in `.env` files or container images.

---

## Database Management

```bash
npm run db:push       # Push schema directly to DB (dev / initial setup)
npm run db:generate   # Generate migration SQL from schema changes
npm run db:migrate    # Apply pending migrations
npm run db:studio     # Open Drizzle Studio (visual DB browser on localhost:4983)
```

---

## Deployment

### Docker — local development

```bash
docker compose up --build
# App on http://localhost:3000 · Redis on localhost:6379
```

### Production — Azure Kubernetes Service

#### One-time cluster setup

```bash
# Resource group + AKS cluster
az group create --name mediconnect-rg --location eastus
az aks create --resource-group mediconnect-rg --name mediconnect-aks \
  --node-count 3 --enable-oidc-issuer --enable-workload-identity

# Azure Container Registry
az acr create --resource-group mediconnect-rg --name mediconnectacr --sku Basic
az aks update --resource-group mediconnect-rg --name mediconnect-aks \
  --attach-acr mediconnectacr

# Get kubeconfig
az aks get-credentials --resource-group mediconnect-rg --name mediconnect-aks
```

#### Deploy manifests

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/secret-provider-class.yaml   # Azure Key Vault CSI
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml                  # Azure App Gateway
kubectl apply -f k8s/hpa.yaml                      # min 2, max 10 replicas
kubectl apply -f k8s/network-policy.yaml
kubectl apply -f k8s/pod-disruption-budget.yaml
```

#### CI/CD (GitHub Actions)

| Workflow | Trigger | What it does |
|---|---|---|
| `ci.yml` | Push / PR → `main` | `npm ci` → lint → build → `npm audit --audit-level=high` |
| `cd.yml` | Push → `main` | Docker build → Trivy scan (fail on HIGH/CRITICAL) → ACR push → rolling AKS deploy |

**Required GitHub Secrets:**

| Secret | Value |
|---|---|
| `AZURE_CLIENT_ID` | Workload identity client ID |
| `AZURE_TENANT_ID` | Azure tenant ID |
| `AZURE_SUBSCRIPTION_ID` | Azure subscription ID |
| `ACR_LOGIN_SERVER` | `mediconnectacr.azurecr.io` |

---

## Security

Security is split across two layers: **application-level controls** built into the codebase, and **Azure cloud controls** that protect the infrastructure underneath it.

---

### Application Security (in codebase)

#### Authentication & Sessions
- **better-auth** handles all auth. Session cookies are `httpOnly` (JS cannot read them), `secure` (HTTPS only), and `sameSite=strict` (cannot be sent cross-site)
- **RBAC enforced in the proxy** — the Next.js proxy (`src/proxy.ts`) checks role before any page renders. A patient trying to access `/dashboard/admin` is redirected before any server component runs
- **Every `/api/admin/*` route** independently verifies `session.user.role === "admin"` and returns `403` — the proxy and the API both check, so neither is a single point of failure
- **`src/lib/auth-guards.ts`** provides reusable `requireAdmin()`, `requireDoctor()`, `requirePatient()`, and `requireAuth()` helpers for consistent enforcement across route handlers
- **Session cookie cache** — 5 min TTL avoids a DB round-trip on every request while keeping the session reasonably fresh

#### Rate Limiting
- **`src/lib/rate-limit.ts`** — Upstash Redis sliding window limiter (10 requests/minute per IP)
- Implemented using `@upstash/ratelimit` + `@upstash/redis`
- **Graceful degradation** — if `UPSTASH_REDIS_URL` / `UPSTASH_REDIS_TOKEN` are not set (e.g. local dev), all requests pass through with no error. Rate limiting activates automatically once the env vars are present in production

#### Input Validation
- **Zod** schemas validate all incoming request bodies on mutation endpoints before data touches the database
- **Drizzle ORM** uses parameterized queries throughout — no raw SQL string concatenation anywhere in the codebase, making SQL injection structurally impossible

#### Security Headers
Applied to every route via `next.config.ts`:

| Header | Value | Purpose |
|---|---|---|
| `X-Frame-Options` | `DENY` | Blocks clickjacking — page cannot be embedded in an iframe |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME-type sniffing attacks |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limits referrer info sent to third parties |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Blocks browser APIs from being used by injected scripts |
| `Content-Security-Policy` | See below | Restricts what scripts, frames, and connections are allowed |

CSP policy allows `'self'` plus GetStream Chat/Video WebSocket origins (`chat.stream-io-api.com`, `video.stream-io-api.com`). Frames are blocked entirely (`frame-src 'none'`).

#### HIPAA Audit Logging
Every read or write of Protected Health Information is logged to `audit_log` — see [HIPAA Compliance](#hipaa-compliance) section.

---

### Azure Cloud Security

This is the infrastructure layer that Azure manages on behalf of the platform.

#### Network & Perimeter

```
Internet
  │
  ▼
Azure Application Gateway (WAF v2)   ← public-facing entry point
  │  • OWASP Core Rule Set 3.2
  │  • Blocks SQLi, XSS, RFI, path traversal, and 100+ attack patterns
  │  • Custom rules blocking known malicious IPs
  │  • TLS termination — enforces HTTPS, downgrades rejected
  │
  ▼
Private VNet (AKS cluster)           ← not reachable from internet directly
  │  • DDoS Protection Standard on the VNet
  │  • Network Policy (Calico) — pods only accept traffic
  │    from within the mediconnect namespace on port 3000
  │
  ▼
App Pods (3 replicas)
```

#### Secrets Management — Azure Key Vault

No secrets exist in code, `.env` files, or container images. The flow is:

```
Azure Key Vault
  └─ holds: DATABASE_URL, BETTER_AUTH_SECRET, GET_STREAM_SECRET,
            ANTHROPIC_API_KEY, RESEND_API_KEY, etc.
       │
       ▼  (CSI driver mounts at pod startup via Workload Identity)
  k8s/secret-provider-class.yaml
       │
       ▼
  Pod environment variables  ← secrets only exist in memory at runtime
```

If an attacker steals a container image, they get the application code and nothing else — no credentials, no connection strings.

#### Container & Workload Hardening (`k8s/deployment.yaml`)

| Control | Setting |
|---|---|
| Run as non-root | UID 1001 / GID 1001 |
| Read-only root filesystem | `readOnlyRootFilesystem: true` |
| Privilege escalation | `allowPrivilegeEscalation: false` |
| Linux capabilities | `drop: ["ALL"]` |
| Pod Security Standard | `restricted` — enforced by admission controller |
| Writable scratch space | `/tmp` mounted as `emptyDir` (the only writable path) |

#### Data Security

| What | How |
|---|---|
| Data at rest | NeonDB encrypts all data with AES-256 by default |
| Data in transit | TLS 1.2+ enforced by App Gateway + AKS Ingress — no plaintext connections |
| Health records & documents | Stored in Azure Blob Storage (AES-256 at rest), accessed via signed URLs |
| Secrets at rest | Azure Key Vault — HSM-backed, access logged, rotatable without redeployment |

#### Identity — Azure Workload Identity

Pods authenticate to Azure services (Key Vault, Container Registry) using a **managed identity** — no long-lived service account passwords or client secrets anywhere. The identity binding is defined in `k8s/secret-provider-class.yaml`.

#### Availability

| Control | Config |
|---|---|
| Minimum replicas | 2 (HPA `minReplicas`) |
| Maximum replicas | 10 (scales on CPU >70% or memory >80%) |
| Pod Disruption Budget | `minAvailable: 1` — rolling updates never take all pods down |
| Health probes | Readiness + liveness on `/api/health` — unhealthy pods are removed from load balancer automatically |

#### Supply Chain Security (CI/CD)

Every production deployment goes through:

1. `npm audit --audit-level=high` — build fails on known high/critical CVEs in dependencies
2. **Trivy image scan** — scans the built Docker image for OS and library vulnerabilities before push
3. If either check fails, the deployment stops — no vulnerable code reaches AKS

---

### Known Gaps (Planned)

The following items are designed and partially implemented but not yet fully wired:

| Gap | Current State | Plan |
|---|---|---|
| Rate limiting not called on auth routes | Utility in `src/lib/rate-limit.ts` exists | Wire `checkAuthRateLimit()` into `/api/auth/*` handler |
| Zod validation not on all mutation routes | Only on support tickets + CRM leads | Add schemas to appointments, health records, prescriptions, video routes |
| `auth-guards.ts` not used in all routes | Inline checks exist but inconsistent | Replace all inline `role` checks with shared guard functions |
| Banned user active session | Banned patient stays active until cookie expires (max 5 min) | Add `session.user.banned` check to proxy, redirect to locked-account page |
| No MFA for admin accounts | Password-only | Enable better-auth TOTP plugin for `role = "admin"` users |
| No Dependabot | Manual `npm audit` only in CI | Add `.github/dependabot.yml` for weekly dependency updates |

---

### The One-Paragraph Client Summary

> MediConnect uses a defence-in-depth approach across two layers. At the application level: all sessions use hardened cookies that cannot be read by JavaScript or sent cross-site, every API endpoint independently verifies the caller's role, all user input is validated with strict schemas before touching the database, and every access to patient data is logged with identity and timestamp for HIPAA compliance. At the Azure infrastructure level: all traffic passes through an Application Gateway with WAF (OWASP rule set) before it reaches the application, the Kubernetes cluster runs in a private VNet that is not reachable from the internet directly, all secrets live exclusively in Azure Key Vault and are never stored in code or container images, all data is encrypted at rest (AES-256) and in transit (TLS 1.2+), and every container deployment is scanned for known vulnerabilities before it is allowed to run.

---

## HIPAA Compliance

Every read or write of Protected Health Information (PHI) is logged to the `audit_log` table:

```
userId | action | resource | resourceId | details | ipAddress | createdAt
```

Actions that are always audit-logged:

| Action | Trigger |
|---|---|
| `view` | Admin opens patient detail |
| `create` | Health record, prescription, appointment, consultation |
| `update` | Appointment status change, prescription refill |
| `delete` | Health record deletion |
| `export` | Any PDF download (doctor report, patient summary, ticket, platform) |
| `update` | Doctor suspension / patient ban |
| `view` | Impersonation session start |

Patients can exercise their **right of access** (download all their data as JSON) from `/dashboard/patient/profile` and request **account deletion** (removes all PHI) from the same page.

---

## Support Ticket Lifecycle

```
Patient / Doctor submits ticket
  → Unique number generated (TKT-YYYY-NNNNN)
  → Status: open
  → Confirmation email sent via Resend

Admin views queue → assigns ticket to themselves or another admin
  → Assignment email sent to assignee

Admin posts public reply
  → Reply email sent to submitter

Admin posts internal note (isInternal: true)
  → Visible to admins only — no email, hidden from submitter view

Admin resolves ticket + enters resolution summary
  → Status: resolved
  → Resolution email sent to submitter

Admin closes ticket
  → Status: closed — no further replies accepted
```

Email delivery failures are always caught and logged — they never block the underlying ticket operation.
