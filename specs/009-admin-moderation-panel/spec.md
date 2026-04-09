# Feature Specification: Admin Moderation Panel

**Feature Branch**: `009-admin-moderation-panel`
**Created**: 2026-04-06
**Status**: Draft
**Input**: Admin management panel covering doctor & patient directories, CRM, support ticket system, PDF exports, and analytics enhancements for the MediConnect telemedicine SaaS platform.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Admin Reviews and Moderates Doctors (Priority: P1)

An admin visits the doctor directory to get a bird's-eye view of all registered doctors. They can see each doctor's photo, name, specialty, rating, and verification status at a glance. When a doctor has suspicious activity or receives repeated patient complaints, the admin suspends their account from within the directory. When the issue is resolved, they reactivate the account.

**Why this priority**: Ensuring only qualified, active doctors are available to patients is the most critical trust and safety concern on the platform. Suspension/reactivation directly protects patient safety.

**Independent Test**: Can be fully tested by navigating to the admin doctor directory, finding a doctor, opening their detail panel, suspending their account, verifying the doctor can no longer accept appointments, then reactivating and verifying the doctor is available again.

**Acceptance Scenarios**:

1. **Given** an admin is logged in, **When** they navigate to the doctor directory, **Then** they see all registered doctors listed with photo, name, specialty, rating, and status badge (Active / Suspended / Pending Verification).
2. **Given** an admin views a doctor's detail panel, **When** they click "Suspend", **Then** the doctor's status changes to "Suspended", the doctor cannot accept new appointments, and the change is recorded in the audit log.
3. **Given** a suspended doctor exists, **When** the admin clicks "Reactivate", **Then** the doctor's status returns to "Active" and they can accept appointments again.
4. **Given** an admin uses the search bar, **When** they type a name or specialty, **Then** the directory filters in real time to matching doctors.

---

### User Story 2 — Admin Reviews and Manages Patients (Priority: P1)

An admin visits the patient directory to see all registered patients with their photos, contact information, appointment history, and account status. When abuse or fraud is detected, the admin bans a patient. They can also unban a patient if the ban was in error.

**Why this priority**: Patient account moderation protects platform integrity and prevents misuse by bad actors, which directly impacts all other users on the platform.

**Independent Test**: Can be fully tested by navigating to the admin patient directory, finding a patient, banning their account, verifying they cannot book new appointments, then unbanning and verifying they can book again.

**Acceptance Scenarios**:

1. **Given** an admin is on the patient directory, **When** the page loads, **Then** all patients are listed with avatar, name, email, join date, last appointment date, total appointments, active prescriptions count, and ban status.
2. **Given** an admin views a patient detail modal, **When** they click "Ban", **Then** the patient is banned, cannot log in, and the action is recorded in the audit log.
3. **Given** a banned patient exists, **When** the admin unbans them, **Then** the patient can log in and use the platform again.
4. **Given** an admin opens a patient's full history (appointments, prescriptions, health records), **Then** the access event is recorded in the audit log (HIPAA compliance).

---

### User Story 3 — Admin Manages Support Tickets (Priority: P2)

Patients and doctors can submit support tickets (complaints, billing issues, technical problems). Admins see all tickets in a queue, assign tickets to themselves or another agent, update priority and status, reply to the submitter, leave internal-only notes, and resolve or close tickets.

**Why this priority**: A structured complaint and support system builds trust and is required for a healthcare platform operating at scale. Unresolved complaints in a medical context carry legal and reputational risk.

**Independent Test**: Can be tested end-to-end: a test patient submits a complaint ticket, an admin sees it in the queue, assigns it, replies, adds an internal note, then resolves it — the patient sees the resolution on their ticket page while the internal note remains hidden from them.

**Acceptance Scenarios**:

1. **Given** a patient submits a ticket with subject, category, and description, **When** the form is submitted, **Then** a ticket is created with a unique ticket number (e.g., TKT-2026-00001), status "open", and the patient receives a confirmation email.
2. **Given** an admin views the support queue, **When** they filter by status, priority, or category, **Then** only matching tickets are displayed.
3. **Given** an admin opens a ticket, **When** they post a reply marked as internal, **Then** the message is visible only to admins, not to the patient.
4. **Given** an admin resolves a ticket and enters a resolution summary, **When** saved, **Then** status changes to "resolved" and the patient is notified by email.
5. **Given** a new reply is added to a ticket, **When** the other party (patient or admin) is not viewing the ticket, **Then** they receive an email notification within 60 seconds.

---

### User Story 4 — Admin Downloads PDF Reports (Priority: P2)

An admin needs to share platform performance data with stakeholders, or produce a doctor or patient summary for a legal or audit inquiry. They can download PDF reports for individual doctors, individual patients, support tickets, and a platform-wide summary — all from within the relevant detail view.

**Why this priority**: Regulatory and stakeholder reporting is a recurring operational need. PDF exports reduce manual work and ensure consistent, professional output.

**Independent Test**: Can be tested by clicking "Download PDF" on a doctor's detail panel and verifying that a correctly structured PDF file is downloaded containing the doctor's stats and appointment history. All sections with no data must show a "no data available" placeholder rather than breaking the layout.

**Acceptance Scenarios**:

1. **Given** an admin is on a doctor's detail panel, **When** they click "Download PDF", **Then** a PDF is downloaded containing the doctor's profile, stats, and appointment history.
2. **Given** an admin is on a patient's detail modal, **When** they click "Download PDF", **Then** a PDF is downloaded containing the patient's demographics, visit history, and prescription summary.
3. **Given** an admin downloads any report, **Then** the export action is recorded in the audit log with admin identity, timestamp, and report type.
4. **Given** an admin is on the analytics page and selects a date range, **When** they click "Export Report", **Then** a platform summary PDF covering that period is downloaded.

---

### User Story 5 — Admin Manages CRM Leads (Priority: P3)

An admin uses the CRM module to track prospective customers (leads) who haven't signed up yet. They can view leads on a Kanban board grouped by status, create new leads, update their status by dragging between columns, add notes to a lead's thread, and review revenue metrics from the paid user base.

**Why this priority**: CRM and revenue tracking are business growth tools — valuable, but not blocking patient safety or core platform operation.

**Independent Test**: Can be tested by creating a new lead, dragging it from "New" to "Contacted" on the Kanban board, adding a note, and verifying the lead's detail page reflects all changes.

**Acceptance Scenarios**:

1. **Given** an admin opens the CRM module, **When** the page loads, **Then** they see a Kanban board with columns: New, Contacted, Qualified, Converted, Lost — each showing its lead cards.
2. **Given** an admin drags a lead card to a different column, **When** dropped, **Then** the lead's status updates immediately and persists on refresh.
3. **Given** an admin adds a note to a lead, **When** saved, **Then** the note appears in the lead's detail page with author name and timestamp.
4. **Given** an admin views the revenue page, **Then** they see total consultation revenue, monthly revenue trend, and top-earning doctors.

---

### User Story 6 — Admin Views Enhanced Analytics (Priority: P3)

An admin navigates to the analytics dashboard to understand platform health — user growth, appointment volume, revenue trends, support ticket resolution rates, and specialty distribution. They can filter by date range and export a summary report.

**Why this priority**: Analytics inform operational and business decisions but do not block immediate platform safety or core workflows.

**Independent Test**: Can be tested by loading the analytics page against a seeded dataset and verifying that all metric cards and charts display correct aggregated values, and that switching the date range filter updates all data correctly.

**Acceptance Scenarios**:

1. **Given** an admin loads the analytics page, **Then** they see metric cards for: Monthly Active Users, Appointment Completion Rate, Total Revenue This Month, Support Ticket Resolution Rate.
2. **Given** an admin selects a custom date range, **When** they apply the filter, **Then** all charts and metric cards update to reflect data within that period.
3. **Given** an admin views the appointment volume chart, **Then** they can toggle between daily, weekly, and monthly groupings.

---

### Edge Cases

- What happens when an admin tries to suspend the last active admin account? The system must prevent this to avoid losing administrative access entirely.
- What happens if a PDF report is requested for an entity with no historical data? A PDF with clearly labeled empty sections ("No appointments recorded") must still be generated successfully.
- What happens if the email notification service is unavailable when a ticket is resolved? The ticket must still be resolved; email failure must not block the operation, and the failure should be logged.
- What happens when a banned patient still has an active session at the time of the ban? Their next authenticated request must result in an immediate session termination and redirect to a locked-account screen.
- What happens if two admins simultaneously update the same ticket's status? The last write wins; no silent data loss. After refresh both admins see the current state.
- What happens when an admin searches the doctor directory with a query that matches no doctors? An empty state message ("No doctors match your search") is shown without errors.

---

## Requirements *(mandatory)*

### Functional Requirements

**Doctor Directory (Admin)**

- **FR-001**: The system MUST display all registered doctors in a searchable, filterable directory accessible only to users with the admin role.
- **FR-002**: Each doctor entry MUST show: profile photo, full name, specialty, rating, review count, total appointments, and current status (Active / Suspended / Pending Verification).
- **FR-003**: Admins MUST be able to suspend and reactivate doctor accounts from the directory without leaving the page.
- **FR-004**: A suspended doctor MUST be prevented from accepting new appointment bookings.
- **FR-005**: Admins MUST be able to view a doctor's full profile, appointment history, revenue total, and review summary in a detail panel.
- **FR-006**: Admins MUST be able to send a system notification email to a doctor from the detail panel.

**Patient Directory (Admin)**

- **FR-007**: The system MUST display all registered patients in a searchable table accessible only to users with the admin role.
- **FR-008**: Each patient row MUST show: avatar, name, email, join date, last appointment date, total appointments, active prescriptions count, health records count, and ban status.
- **FR-009**: Admins MUST be able to ban and unban patient accounts.
- **FR-010**: A banned patient MUST be unable to log in or use any platform features, and any existing session MUST be invalidated.
- **FR-011**: Admin access to a patient's full medical history (appointments, prescriptions, health records) MUST be recorded in the HIPAA audit log with the admin's identity, timestamp, and the records accessed.
- **FR-012**: Admins MUST be able to initiate a patient impersonation session for support purposes using the platform's built-in capability.

**Support Ticket System**

- **FR-013**: Patients and doctors MUST be able to submit support tickets with: subject, category (complaint / report / billing / technical / other), priority, description, and optional file attachments.
- **FR-014**: Each ticket MUST be assigned a unique human-readable ticket number in the format TKT-YYYY-NNNNN, auto-generated on creation.
- **FR-015**: Tickets MUST support the following priority levels: low, medium, high, urgent.
- **FR-016**: Ticket status MUST follow the lifecycle: open → in_progress → resolved → closed.
- **FR-017**: Admins MUST be able to assign a ticket to themselves or another admin.
- **FR-018**: Each ticket MUST support a chronological message thread where both the submitter and the assigned admin can post replies.
- **FR-019**: Admins MUST be able to post internal notes on a ticket that are NOT visible to the ticket submitter.
- **FR-020**: Email notifications MUST be triggered on: ticket creation (to submitter), ticket assignment (to assignee), new message added (to the non-authoring party), and ticket resolved (to submitter).
- **FR-021**: Submitters MUST be able to view their own ticket list and the full message thread for each of their tickets.
- **FR-022**: Tickets MAY be linked to a related entity (appointment, doctor, or prescription) for context.

**PDF Export**

- **FR-023**: Admins MUST be able to download a Doctor Profile PDF report from the doctor detail panel.
- **FR-024**: Admins MUST be able to download a Patient Summary PDF report from the patient detail modal.
- **FR-025**: Admins MUST be able to download a Ticket Report PDF from a support ticket's detail view.
- **FR-026**: Admins MUST be able to download a Platform Summary PDF from the analytics page, scoped to a selected date range.
- **FR-027**: Every PDF download MUST write an entry to the audit log containing: admin identity, report type, subject entity ID (where applicable), and timestamp.
- **FR-028**: PDF reports MUST handle empty data sections gracefully, displaying a labeled placeholder rather than omitting the section entirely.

**CRM Module**

- **FR-029**: Admins MUST be able to create, view, update, and delete CRM leads.
- **FR-030**: Each lead MUST record: name, email, phone, company, source (referral / ads / organic / demo), status (new / contacted / qualified / converted / lost), notes, and the admin the lead is assigned to.
- **FR-031**: The CRM overview MUST display a Kanban board where leads are grouped by status and can be moved between columns by dragging.
- **FR-032**: Admins MUST be able to add threaded notes to any lead, which appear in the lead's detail view with author and timestamp.
- **FR-033**: The CRM revenue page MUST display: total consultation revenue to date, monthly revenue trend chart, and a ranked list of top-earning doctors.

**Analytics Enhancement**

- **FR-034**: The admin analytics dashboard MUST display metric cards for: Monthly Active Users, Appointment Completion Rate, Average Consultation Duration, Total Revenue This Month, Support Ticket Resolution Rate, and Average Doctor Response Time.
- **FR-035**: The analytics dashboard MUST include the following charts: Appointment Volume (bar chart, daily/weekly/monthly toggle), Revenue Trend (line chart), User Growth (cumulative line chart), Specialty Distribution (pie chart), Ticket Metrics by category and status.
- **FR-036**: Admins MUST be able to filter all analytics data by a custom date range using a date range picker.

**Security & Access**

- **FR-037**: All admin-only endpoints MUST verify that the requesting user holds the admin role before returning data or performing mutations; unauthorized requests MUST return a 403 response.
- **FR-038**: All admin actions that modify user accounts (suspend, ban, impersonate), access PHI, or export data MUST be written to the audit log.

### Key Entities

- **Doctor (extended)**: A registered user with `userType = "doctor"` linked to a doctor profile record. Moderation attributes: verification status, suspended flag.
- **Patient (extended)**: A registered user with `userType = "patient"`. Moderation attribute: `banned` flag.
- **CRM Lead**: A prospective customer who has not yet registered on the platform. Attributes: contact info, lead source, funnel status, assigned admin, and a threaded notes history.
- **CRM Note**: A timestamped note authored by an admin, attached to either a CRM lead or an existing user record.
- **Support Ticket**: A structured issue submitted by a patient or doctor. Attributes: unique ticket number, category, priority, lifecycle status, submitter, assignee, optional related entity reference, resolution text, and message thread.
- **Support Ticket Message**: A single entry in a ticket's message thread, authored by the submitter or an admin, with an optional internal-only flag.
- **PDF Report**: A document generated on demand by an admin for a specific entity or date range. Streamed to the browser on each request; not stored in the database.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An admin can suspend or ban any user account within 3 clicks from the directory view.
- **SC-002**: A support ticket submitted by a patient appears in the admin queue within 5 seconds of submission under normal load.
- **SC-003**: A PDF report for any single entity downloads within 10 seconds of the admin clicking the button, for entities with up to 5 years of historical data.
- **SC-004**: Email notifications for ticket events are delivered within 60 seconds of the triggering action under normal operating conditions.
- **SC-005**: The analytics dashboard displays all metric cards and at least the first chart within 3 seconds on a standard broadband connection.
- **SC-006**: 100% of admin actions that modify user accounts, access PHI, or produce data exports are recorded in the audit log with no gaps.
- **SC-007**: The CRM Kanban board supports moving a lead between any two status columns without a full page reload.
- **SC-008**: Searching the doctor or patient directories filters results within 300 milliseconds of each keystroke.

---

## Assumptions

- The `better-auth` admin plugin already provides `ban/unban` and `impersonation` capabilities; the admin panel invokes these existing methods rather than reimplementing account locking.
- The existing `audit_log` table and logging pattern from the patient dashboard implementation is reused for all new admin actions without requiring schema changes.
- Email notifications will use the Resend transactional email service; no SMTP or self-hosted mail infrastructure is required.
- Support ticket file attachments reference externally hosted URLs (Azure Blob Storage), consistent with how health records are handled; no new file-storage infrastructure is introduced for this feature.
- The CRM module is visible and accessible only to users with the admin role; patients and doctors have no exposure to CRM data or revenue figures.
- Doctor impersonation is restricted to admin-role users and every impersonation session initiation is recorded in the audit log.
- The "suspended" status for doctors is derived by setting the user's `banned` flag via `better-auth`; no separate suspension column is required.
- Admin UI pages are primarily designed for desktop use and are acceptable at a minimum supported width of 768px; full mobile optimization is a future enhancement.
- Chart data for the analytics dashboard is fetched from dedicated server-side aggregation endpoints, not computed client-side from raw records.
