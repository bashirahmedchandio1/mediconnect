# MediConnect Telemedicine SaaS — Full Product Specification

> **Date:** 2026-04-05  
> **Stack:** Next.js 16 (App Router) · React 19 · better-auth · Drizzle ORM · NeonDB (Postgres) · GetStream Chat/Video · Anthropic Claude AI · Tailwind CSS · shadcn/ui  
> **Deployment target:** Azure Kubernetes Service (AKS) with Azure Container Registry (ACR)

---

## 1. Project Overview

MediConnect is a multi-tenant telemedicine SaaS platform with three user roles:

| Role | Responsibilities |
|------|-----------------|
| `admin` | Platform management, CRM, moderation, analytics, reporting |
| `doctor` | Patient consultations, scheduling, prescriptions |
| `patient` | Book appointments, video/chat consultations, health records |

This spec covers:
1. **Admin Sales & CRM module** (new)
2. **Doctor directory with profile photos** (new)
3. **Patient directory with profile photos & details** (new)
4. **Customer Service / Complaint & Report system** (new)
5. **PDF export/download for admin** (new)
6. **Cloud security hardening** (new)
7. **Docker containerization + Kubernetes on Azure** (new)

---

## 2. Existing System Inventory

### 2.1 Database Schema (Drizzle / NeonDB)

| Table | Key Fields |
|-------|-----------|
| `user` | id, name, email, image, role (`admin`/`user`), userType (`doctor`/`patient`), banned |
| `session` | JWT sessions via better-auth |
| `doctor_profile` | specialty, licenseNumber, bio, yearsExperience, languages, consultationFee, availability, rating |
| `appointment` | patientId, doctorId, scheduledAt, type (`video`/`chat`/`in-person`), status |
| `consultation` | appointmentId, diagnosis, notes, recordingUrl, transcriptUrl |
| `prescription` | medicationName, dosage, frequency, refills, status |
| `health_record` | type, fileUrl, mimeType, recordDate |
| `ai_insight` | type, title, content, priority, dismissed |
| `audit_log` | userId, action, resource, resourceId, ipAddress (HIPAA compliance) |

### 2.2 Existing Admin Panel

- Stats cards (total users, admins, doctors, patients, pending, banned)
- User table with search by name/email
- Sidebar nav: Overview · Users · Roles · Analytics · Settings

### 2.3 Auth

- better-auth with admin plugin
- Email/password sign-in
- RBAC: `role` (admin/user) + `userType` (doctor/patient)
- Session cookie cache (5 min TTL)

---

## 3. New Feature Specifications

### 3.1 Admin CRM (Sales Module)

**Goal:** Give admins a CRM view of the platform's "customers" — organizations, referral sources, and revenue pipeline.

#### 3.1.1 New DB Tables

```sql
-- crm_leads: prospects who haven't signed up yet
crm_lead (
  id text PK,
  name text,
  email text,
  phone text,
  company text,
  source text,          -- "referral" | "ads" | "organic" | "demo"
  status text,          -- "new" | "contacted" | "qualified" | "converted" | "lost"
  notes text,
  assignedTo text → user.id,
  createdAt timestamp,
  updatedAt timestamp
)

-- crm_notes: threaded notes on any CRM entity
crm_note (
  id text PK,
  entityType text,      -- "lead" | "user"
  entityId text,
  authorId text → user.id,
  content text,
  createdAt timestamp
)
```

#### 3.1.2 UI Pages

- `/dashboard/admin/crm` — CRM overview (pipeline Kanban board grouped by status)
- `/dashboard/admin/crm/leads` — Leads table with filters by source/status/assignee
- `/dashboard/admin/crm/leads/[id]` — Lead detail: contact info, status history, notes thread
- `/dashboard/admin/crm/revenue` — Revenue metrics: total consult revenue, MRR trend, top-earning doctors

#### 3.1.3 Components

```
src/components/dashboard/admin/crm/
  CRMOverview.tsx        — summary cards + pipeline funnel chart
  LeadsKanban.tsx        — drag-and-drop Kanban board (columns = statuses)
  LeadCard.tsx           — compact card used in Kanban
  LeadDetail.tsx         — full lead profile with notes
  RevenueChart.tsx       — monthly revenue bar chart (using Recharts or native SVG)
  LeadsTable.tsx         — filterable/sortable leads table
```

#### 3.1.4 API Routes

```
POST   /api/admin/crm/leads         — create lead
GET    /api/admin/crm/leads         — list leads (query: status, source, page)
PATCH  /api/admin/crm/leads/[id]    — update status/assignee/notes
DELETE /api/admin/crm/leads/[id]    — delete lead
GET    /api/admin/crm/revenue       — aggregated revenue from appointments
POST   /api/admin/crm/notes         — add note to lead/user
```

---

### 3.2 Doctor Directory (Admin View)

**Goal:** Admin sees all doctors with their profile photo, specialty, rating, and key metrics.

#### 3.2.1 UI Page

- `/dashboard/admin/doctors` — Doctor directory

#### 3.2.2 Components

```
src/components/dashboard/admin/doctors/
  DoctorDirectory.tsx    — grid/list toggle, search, filter by specialty
  DoctorCard.tsx         — photo, name, specialty, rating stars, status badge, action menu
  DoctorDetailModal.tsx  — slide-over panel: full profile, appointment history, revenue, reviews
  DoctorStatusBadge.tsx  — "Active" | "Suspended" | "Pending Verification"
```

#### 3.2.3 DoctorCard Data

```typescript
interface DoctorCardData {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;      // user.image
  specialty: string;
  licenseNumber: string | null;
  yearsExperience: number;
  consultationFee: string;
  rating: string;
  reviewCount: number;
  totalAppointments: number;     // aggregated from appointments table
  completedConsultations: number;
  status: "active" | "suspended" | "pending";
  joinedAt: Date;
}
```

#### 3.2.4 Admin Actions on Doctors

- Suspend / reactivate doctor account
- View full appointment history
- Download doctor report as PDF (see §3.5)
- Send system notification (email)

#### 3.2.5 API Routes

```
GET    /api/admin/doctors              — list all doctors with joined profile data
GET    /api/admin/doctors/[id]         — doctor detail + stats
PATCH  /api/admin/doctors/[id]/status  — suspend/activate
```

---

### 3.3 Patient Directory (Admin View)

**Goal:** Admin sees all patients with photo, demographics, health summary, and engagement metrics.

#### 3.3.1 UI Page

- `/dashboard/admin/patients` — Patient directory

#### 3.3.2 Components

```
src/components/dashboard/admin/patients/
  PatientDirectory.tsx   — searchable table with avatar + key details
  PatientRow.tsx         — table row: photo, name, email, last visit, appointment count, status
  PatientDetailModal.tsx — slide-over: demographics, appointment history, prescriptions, health records count
  PatientMetricBadges.tsx
```

#### 3.3.3 PatientRow Data

```typescript
interface PatientRowData {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  joinedAt: Date;
  lastAppointmentAt: Date | null;
  totalAppointments: number;
  activePrescriptions: number;
  healthRecordsCount: number;
  banned: boolean;
}
```

#### 3.3.4 Admin Actions on Patients

- Ban / unban patient
- View full medical history (audit-logged)
- Download patient summary PDF (see §3.5)
- Impersonate session (better-auth admin plugin — for support)

#### 3.3.5 API Routes

```
GET    /api/admin/patients              — list patients with aggregated stats
GET    /api/admin/patients/[id]         — patient detail + history
PATCH  /api/admin/patients/[id]/status  — ban/unban
POST   /api/admin/patients/[id]/impersonate — start impersonation session
```

---

### 3.4 Customer Service — Complaints & Reports System

**Goal:** Allow patients and doctors to file complaints or reports; admins can review, assign, and resolve them.

#### 3.4.1 New DB Table

```sql
support_ticket (
  id text PK,
  ticketNumber text UNIQUE,    -- auto-generated: "TKT-2026-00001"
  submittedBy text → user.id,
  assignedTo text → user.id,   -- admin/support agent
  category text,               -- "complaint" | "report" | "billing" | "technical" | "other"
  priority text,               -- "low" | "medium" | "high" | "urgent"
  status text,                 -- "open" | "in_progress" | "resolved" | "closed"
  subject text,
  description text,
  attachmentUrls json[],       -- file URLs (Azure Blob Storage)
  relatedEntityType text,      -- "appointment" | "doctor" | "prescription" | null
  relatedEntityId text,
  resolvedAt timestamp,
  resolution text,
  createdAt timestamp,
  updatedAt timestamp
)

support_ticket_message (
  id text PK,
  ticketId text → support_ticket.id,
  authorId text → user.id,
  content text,
  isInternal boolean,          -- internal admin note vs patient-visible reply
  createdAt timestamp
)
```

#### 3.4.2 UI Pages

**Patient/Doctor side:**
- `/dashboard/patient/support` — My tickets list + "File a complaint" button
- `/dashboard/patient/support/new` — Complaint/report form
- `/dashboard/patient/support/[ticketId]` — Ticket thread view

**Admin side:**
- `/dashboard/admin/support` — All tickets table with filters (status, priority, category, assignee)
- `/dashboard/admin/support/[ticketId]` — Ticket detail: messages thread, status controls, assignee picker, resolution form

#### 3.4.3 Components

```
src/components/dashboard/shared/support/
  TicketForm.tsx          — new ticket form (subject, category, description, file upload)
  TicketList.tsx          — sortable list of tickets
  TicketCard.tsx          — compact ticket row with status badge and priority indicator
  TicketDetail.tsx        — full thread with message input
  TicketStatusBadge.tsx
  TicketPriorityBadge.tsx

src/components/dashboard/admin/support/
  AdminTicketQueue.tsx    — admin full table with bulk actions
  TicketAssignmentPanel.tsx
  ResolutionForm.tsx
```

#### 3.4.4 API Routes

```
POST   /api/support/tickets              — submit new ticket (patient/doctor)
GET    /api/support/tickets              — list own tickets
GET    /api/support/tickets/[id]         — ticket detail + messages
POST   /api/support/tickets/[id]/messages — add reply

GET    /api/admin/support/tickets        — all tickets (admin)
PATCH  /api/admin/support/tickets/[id]   — update status/priority/assignee/resolution
POST   /api/admin/support/tickets/[id]/messages — admin reply or internal note
```

#### 3.4.5 Email Notifications

Trigger email on:
- Ticket created → confirmation to submitter
- Ticket assigned → admin notification
- New message → notify the other party
- Ticket resolved → notify submitter

Use a transactional email service (Resend or SendGrid) via a `POST /api/notifications/email` internal endpoint.

---

### 3.5 PDF Export / Download

**Goal:** Admin can generate and download PDF reports for doctors, patients, platform analytics, and individual tickets.

#### 3.5.1 PDF Report Types

| Report | Route | Description |
|--------|-------|-------------|
| Platform Summary | `/api/admin/reports/platform` | KPIs: users, revenue, appointments, top doctors |
| Doctor Profile | `/api/admin/reports/doctor/[id]` | Doctor stats, appointment history, reviews |
| Patient Summary | `/api/admin/reports/patient/[id]` | Patient demographics, visit history, prescriptions |
| Ticket Report | `/api/admin/reports/ticket/[id]` | Full ticket thread + resolution |
| Custom Date Range | `/api/admin/reports/custom` | Filtered by date range + category |

#### 3.5.2 Implementation

Use `@react-pdf/renderer` to define PDF templates as React components.

```
src/lib/pdf/
  PlatformReportPDF.tsx   — platform-wide KPI report layout
  DoctorReportPDF.tsx     — doctor profile report layout
  PatientReportPDF.tsx    — patient summary report layout
  TicketReportPDF.tsx     — support ticket report layout
  pdf-styles.ts           — shared StyleSheet definitions
  generate-pdf.ts         — server-side PDF stream generator
```

#### 3.5.3 API Pattern

Each report endpoint:
1. Verifies `admin` role from session
2. Queries DB for report data
3. Writes audit log entry (`action: "export"`)
4. Streams `Content-Type: application/pdf` response with `Content-Disposition: attachment`

#### 3.5.4 Frontend

- Download buttons in doctor/patient detail modals
- "Export Report" button on analytics page with date range picker
- Ticket detail has "Download PDF" button

---

## 4. Admin Analytics Enhancement

Extend `/dashboard/admin/analytics` with:

### 4.1 Metrics Cards

- Monthly Active Users (patients + doctors)
- Appointment completion rate
- Average consultation duration
- Total revenue this month (sum of consultation fees)
- Support ticket resolution rate
- Doctor response time (avg minutes from booking to confirmation)

### 4.2 Charts

```
src/components/dashboard/admin/analytics/
  AppointmentVolumeChart.tsx  — daily/weekly/monthly bar chart
  RevenueChart.tsx            — revenue trend line chart
  UserGrowthChart.tsx         — cumulative users over time
  SpecialtyDistribution.tsx   — pie chart of doctor specialties
  TicketMetricsChart.tsx      — tickets by category/status
```

### 4.3 API Routes

```
GET /api/admin/analytics/overview    — KPI summary cards
GET /api/admin/analytics/appointments — time-series appointment data
GET /api/admin/analytics/revenue      — time-series revenue data
GET /api/admin/analytics/users        — user growth data
```

---

## 5. Updated Sidebar Navigation (Admin)

```typescript
admin: [
  { href: "/dashboard/admin",              label: "Overview",          icon: LayoutDashboard },
  { href: "/dashboard/admin/users",        label: "Users",             icon: Users },
  { href: "/dashboard/admin/doctors",      label: "Doctors",           icon: Stethoscope },
  { href: "/dashboard/admin/patients",     label: "Patients",          icon: Heart },
  { href: "/dashboard/admin/crm",          label: "CRM",               icon: TrendingUp },
  { href: "/dashboard/admin/support",      label: "Support Tickets",   icon: LifeBuoy },
  { href: "/dashboard/admin/analytics",    label: "Analytics",         icon: BarChart3 },
  { href: "/dashboard/admin/roles",        label: "Roles",             icon: ShieldCheck },
  { href: "/dashboard/admin/settings",     label: "Settings",          icon: Settings },
]
```

---

## 6. Cloud Security Hardening

### 6.1 Authentication & Authorization

- **Rotate BETTER_AUTH_SECRET** to a 256-bit cryptographically random value (via Azure Key Vault)
- **Rate limiting:** Apply rate limits to auth routes (`/api/auth/*`) using `@upstash/ratelimit` (Redis-backed on Azure Cache for Redis)
- **CSRF protection:** better-auth provides this by default — ensure `BETTER_AUTH_URL` is set to the production domain
- **Session hardening:**
  - `httpOnly: true`, `secure: true`, `sameSite: strict` cookies
  - Reduce session cookie cache to 2 min in production
- **MFA (TOTP):** Add better-auth TOTP plugin for admin accounts

### 6.2 API Security

- All `/api/admin/*` routes must verify `session.user.role === "admin"` — create a shared `requireAdmin(headers)` helper in `src/lib/auth-guards.ts`
- All `/api/doctor/*` routes must verify `session.user.userType === "doctor"`
- Input validation with `zod` on all API route request bodies
- SQL injection prevention: Drizzle ORM uses parameterized queries by default — no raw SQL
- **Content Security Policy (CSP):** Set via `next.config.ts` headers
- **HTTPS only:** Enforce via AKS Ingress TLS termination (cert-manager + Let's Encrypt or Azure-managed cert)

### 6.3 Data Security

- **Encryption at rest:** NeonDB encrypts data at rest by default; Azure Blob Storage uses AES-256
- **Encryption in transit:** TLS 1.2+ enforced everywhere
- **PHI/PII handling:** Health records stored in Azure Blob Storage (not in DB); only signed URLs exposed
- **HIPAA audit log:** Every `view`, `create`, `update`, `delete`, `export` on PHI resources must write to `audit_log` table
- **Secrets management:** All secrets (DB URL, API keys, auth secrets) sourced from **Azure Key Vault** via the AKS workload identity binding — never in code or container images

### 6.4 Network Security

- AKS cluster in a **private VNet** with Network Policies (Calico)
- **Azure Application Gateway** (WAF v2) in front of AKS Ingress as the public-facing layer
- WAF rules: OWASP Core Rule Set 3.2, custom rules blocking known bad IPs
- **DDoS Protection Standard** enabled on the VNet
- Internal services (DB proxy, Redis) not exposed externally — only pod-to-pod via ClusterIP
- **Pod Security Standards:** `restricted` profile enforced via admission controller

### 6.5 Dependency Security

- `npm audit` run in CI — block builds on high/critical CVEs
- **Dependabot** configured in GitHub for weekly updates
- Docker images built from `node:20-alpine` (minimal attack surface) and scanned with **Trivy** in CI

---

## 7. Docker Containerization

### 7.1 Dockerfile

```dockerfile
# Stage 1: deps
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 2: builder
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Stage 3: runner
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
```

**next.config.ts** must enable `output: "standalone"`.

### 7.2 Docker Compose (Local Dev)

```yaml
services:
  app:
    build: .
    ports: ["3000:3000"]
    env_file: .env.local
    depends_on: [redis]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
```

### 7.3 .dockerignore

```
.git
node_modules
.next
.env*
*.md
```

---

## 8. Kubernetes on Azure (AKS)

### 8.1 Azure Infrastructure

| Resource | Name | Purpose |
|----------|------|---------|
| Resource Group | `mediconnect-rg` | Container for all resources |
| Azure Container Registry | `mediconnectacr` | Store Docker images |
| AKS Cluster | `mediconnect-aks` | Runs application pods |
| Azure Key Vault | `mediconnect-kv` | Secrets management |
| Azure Cache for Redis | `mediconnect-redis` | Rate limiting, session cache |
| Azure Application Gateway | `mediconnect-agw` | WAF + Ingress |
| Azure DNS Zone | `mediconnect.health` | DNS management |

### 8.2 Kubernetes Manifests

```
k8s/
  namespace.yaml
  deployment.yaml
  service.yaml
  ingress.yaml
  hpa.yaml
  secret-provider-class.yaml   — Azure Key Vault CSI driver
  network-policy.yaml
  pod-disruption-budget.yaml
```

#### namespace.yaml

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: mediconnect
  labels:
    pod-security.kubernetes.io/enforce: restricted
```

#### deployment.yaml (key sections)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: mediconnect-app
  namespace: mediconnect
spec:
  replicas: 3
  selector:
    matchLabels:
      app: mediconnect-app
  template:
    metadata:
      labels:
        app: mediconnect-app
    spec:
      serviceAccountName: mediconnect-sa   # bound to Azure Workload Identity
      securityContext:
        runAsNonRoot: true
        runAsUser: 1001
        fsGroup: 1001
      containers:
        - name: app
          image: mediconnectacr.azurecr.io/mediconnect-app:latest
          ports:
            - containerPort: 3000
          envFrom:
            - secretRef:
                name: mediconnect-secrets   # populated via Key Vault CSI
          resources:
            requests:
              cpu: "250m"
              memory: "512Mi"
            limits:
              cpu: "1000m"
              memory: "1Gi"
          readinessProbe:
            httpGet:
              path: /api/health
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 5
          livenessProbe:
            httpGet:
              path: /api/health
              port: 3000
            initialDelaySeconds: 30
            periodSeconds: 15
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
```

#### hpa.yaml (Horizontal Pod Autoscaler)

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: mediconnect-hpa
  namespace: mediconnect
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: mediconnect-app
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
```

#### ingress.yaml

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: mediconnect-ingress
  namespace: mediconnect
  annotations:
    kubernetes.io/ingress.class: azure/application-gateway
    appgw.ingress.kubernetes.io/ssl-redirect: "true"
    appgw.ingress.kubernetes.io/waf-policy-for-path: /subscriptions/.../wafpolicies/mediconnect-waf
spec:
  tls:
    - hosts:
        - app.mediconnect.health
      secretName: mediconnect-tls
  rules:
    - host: app.mediconnect.health
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: mediconnect-app
                port:
                  number: 3000
```

### 8.3 Health Check Endpoint

Add `/api/health/route.ts`:

```typescript
export async function GET() {
  // Optionally ping DB
  return Response.json({ status: "ok", timestamp: new Date().toISOString() });
}
```

### 8.4 CI/CD Pipeline (GitHub Actions)

```
.github/workflows/
  ci.yml       — lint, type-check, npm audit, unit tests
  cd.yml       — build Docker image, push to ACR, deploy to AKS
```

**cd.yml key steps:**
1. `docker build` with `--build-arg` for build-time secrets (none — runtime only)
2. `trivy image` scan — fail on HIGH/CRITICAL CVEs
3. `docker push mediconnectacr.azurecr.io/mediconnect-app:$SHA`
4. `az aks get-credentials`
5. `kubectl set image deployment/mediconnect-app app=mediconnectacr.azurecr.io/mediconnect-app:$SHA -n mediconnect`
6. `kubectl rollout status deployment/mediconnect-app -n mediconnect`

---

## 9. Environment Variables & Secrets

### 9.1 Variables Required at Runtime

| Variable | Source in Prod | Description |
|----------|----------------|-------------|
| `BETTER_AUTH_SECRET` | Azure Key Vault | 256-bit random string |
| `BETTER_AUTH_URL` | Deployment env | Production domain URL |
| `NEXT_PUBLIC_APP_URL` | Deployment env | Public app URL |
| `DATABASE_URL` | Azure Key Vault | NeonDB connection string |
| `GET_STREAM_API_KEY` | Azure Key Vault | GetStream key |
| `GET_STREAM_SECRET` | Azure Key Vault | GetStream secret |
| `ANTHROPIC_API_KEY` | Azure Key Vault | Claude API key |
| `RESEND_API_KEY` | Azure Key Vault | Email service key |
| `AZURE_STORAGE_CONNECTION_STRING` | Azure Key Vault | Blob storage for health records |
| `UPSTASH_REDIS_URL` | Azure Key Vault | Rate limiting Redis |
| `UPSTASH_REDIS_TOKEN` | Azure Key Vault | Rate limiting Redis token |

### 9.2 Key Vault CSI Driver Setup

```yaml
apiVersion: secrets-store.csi.x-k8s.io/v1
kind: SecretProviderClass
metadata:
  name: mediconnect-secrets
  namespace: mediconnect
spec:
  provider: azure
  parameters:
    usePodIdentity: "false"
    useVMManagedIdentity: "false"
    clientID: "<workload-identity-client-id>"
    keyvaultName: mediconnect-kv
    tenantId: "<azure-tenant-id>"
    objects: |
      array:
        - |
          objectName: BETTER-AUTH-SECRET
          objectType: secret
        - |
          objectName: DATABASE-URL
          objectType: secret
        # ... etc
  secretObjects:
    - secretName: mediconnect-secrets
      type: Opaque
      data:
        - objectName: BETTER-AUTH-SECRET
          key: BETTER_AUTH_SECRET
        - objectName: DATABASE-URL
          key: DATABASE_URL
```

---

## 10. New Dependencies to Add

```bash
# PDF generation
npm install @react-pdf/renderer

# Input validation
npm install zod

# Rate limiting
npm install @upstash/ratelimit @upstash/redis

# Email notifications
npm install resend

# Charts for analytics
npm install recharts

# Azure Blob Storage (health records)
npm install @azure/storage-blob

# Drag-and-drop for CRM Kanban
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

---

## 11. Implementation Phases

### Phase 1 — Admin Core (Week 1–2)
- [ ] Doctor directory page with profile photos + DoctorCard
- [ ] Patient directory page with PatientRow + photos
- [ ] Extend admin sidebar with new nav items
- [ ] Update Drizzle schema with `crm_lead`, `crm_note`, `support_ticket`, `support_ticket_message` tables + run migration

### Phase 2 — CRM Module (Week 2–3)
- [ ] CRM overview + leads table
- [ ] Leads Kanban board
- [ ] Lead detail page + notes
- [ ] Revenue metrics page

### Phase 3 — Support / Complaints (Week 3–4)
- [ ] Ticket submission form (patient/doctor)
- [ ] Patient ticket list + detail view
- [ ] Admin ticket queue + assignment + resolution
- [ ] Email notifications via Resend

### Phase 4 — PDF Exports (Week 4)
- [ ] `@react-pdf/renderer` PDF templates (platform, doctor, patient, ticket)
- [ ] Admin report download buttons
- [ ] Audit log entries for exports

### Phase 5 — Analytics (Week 4–5)
- [ ] Analytics API routes with aggregations
- [ ] Recharts-based analytics dashboard
- [ ] Date range picker + export to PDF

### Phase 6 — Security Hardening (Week 5)
- [ ] `zod` validation on all API routes
- [ ] `requireAdmin` / `requireDoctor` / `requirePatient` auth guards
- [ ] Rate limiting on auth routes
- [ ] CSP headers in next.config.ts
- [ ] Move secrets to `.env.production` template + document Key Vault setup
- [ ] `npm audit` + Dependabot configuration

### Phase 7 — Containerization & Deployment (Week 6)
- [ ] Multi-stage Dockerfile + `output: "standalone"` in next.config.ts
- [ ] `docker-compose.yml` for local dev
- [ ] `/api/health` endpoint
- [ ] Kubernetes manifests (`k8s/` directory)
- [ ] GitHub Actions CI/CD (`ci.yml` + `cd.yml`)
- [ ] Azure infrastructure provisioning (AKS, ACR, Key Vault, App Gateway, Redis)

---

## 12. File Structure After Full Implementation

```
main/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   │   ├── crm/leads/route.ts
│   │   │   │   ├── crm/leads/[id]/route.ts
│   │   │   │   ├── crm/notes/route.ts
│   │   │   │   ├── crm/revenue/route.ts
│   │   │   │   ├── doctors/route.ts
│   │   │   │   ├── doctors/[id]/route.ts
│   │   │   │   ├── doctors/[id]/status/route.ts
│   │   │   │   ├── patients/route.ts
│   │   │   │   ├── patients/[id]/route.ts
│   │   │   │   ├── patients/[id]/status/route.ts
│   │   │   │   ├── patients/[id]/impersonate/route.ts
│   │   │   │   ├── support/tickets/route.ts
│   │   │   │   ├── support/tickets/[id]/route.ts
│   │   │   │   ├── support/tickets/[id]/messages/route.ts
│   │   │   │   ├── analytics/overview/route.ts
│   │   │   │   ├── analytics/appointments/route.ts
│   │   │   │   ├── analytics/revenue/route.ts
│   │   │   │   ├── analytics/users/route.ts
│   │   │   │   └── reports/
│   │   │   │       ├── platform/route.ts
│   │   │   │       ├── doctor/[id]/route.ts
│   │   │   │       ├── patient/[id]/route.ts
│   │   │   │       └── ticket/[id]/route.ts
│   │   │   ├── support/tickets/route.ts
│   │   │   ├── support/tickets/[id]/route.ts
│   │   │   ├── support/tickets/[id]/messages/route.ts
│   │   │   └── health/route.ts
│   │   └── dashboard/
│   │       └── admin/
│   │           ├── doctors/page.tsx
│   │           ├── patients/page.tsx
│   │           ├── crm/page.tsx
│   │           ├── crm/leads/page.tsx
│   │           ├── crm/leads/[id]/page.tsx
│   │           ├── crm/revenue/page.tsx
│   │           ├── support/page.tsx
│   │           ├── support/[ticketId]/page.tsx
│   │           └── analytics/page.tsx
│   ├── components/
│   │   └── dashboard/
│   │       └── admin/
│   │           ├── doctors/
│   │           ├── patients/
│   │           ├── crm/
│   │           ├── support/
│   │           └── analytics/
│   └── lib/
│       ├── auth-guards.ts
│       ├── pdf/
│       └── validations/
├── k8s/
│   ├── namespace.yaml
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── ingress.yaml
│   ├── hpa.yaml
│   ├── secret-provider-class.yaml
│   ├── network-policy.yaml
│   └── pod-disruption-budget.yaml
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── cd.yml
├── Dockerfile
├── .dockerignore
└── docker-compose.yml
```
