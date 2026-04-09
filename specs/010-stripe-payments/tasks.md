# Tasks: Stripe Payment Integration

**Input**: Design documents from `/specs/010-stripe-payments/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install Stripe SDK, configure environment, and set up the shared Stripe client that all stories depend on.

- [X] T001 Install `stripe` npm package and add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_MONTHLY_PRICE_ID`, `STRIPE_ANNUAL_PRICE_ID` to `.env.local` and `.env.example` in `main/`
- [X] T002 Create Stripe SDK client singleton in `main/src/lib/stripe.ts` (exports `stripe` client instance and plan-fetching helpers `getStripePlans()`)
- [X] T003 [P] Create Zod validation schemas for Stripe request bodies in `main/src/lib/validations/stripe.ts` (schemas: `CreateCheckoutSessionSchema`, `CreatePortalSessionSchema`, `RefundRequestSchema`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before any user story can be implemented — DB schema, migration, and subscription gate middleware.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 Extend Drizzle schema in `main/src/lib/db/schema.ts`: add `doctor_subscription` table, `consultation_payment` table, `stripe_customer_id` column to `user` table, and `subscription_status` column to `doctor_profile` table (per `data-model.md`)
- [X] T005 Run `npm run db:push` in `main/` to apply schema changes to NeonDB (verify with Drizzle Studio that new tables exist)
- [X] T006 [P] Export new Drizzle inferred types (`DoctorSubscription`, `NewDoctorSubscription`, `ConsultationPayment`, `NewConsultationPayment`) from `main/src/lib/db/schema.ts`
- [X] T007 Create the Stripe webhook handler skeleton in `main/src/app/api/stripe/webhook/route.ts` — signature verification with `stripe.webhooks.constructEvent()`, raw body parsing (disable Next.js body parser for this route), event routing switch statement, 200 response before processing
- [X] T008 Create webhook event handler module `main/src/lib/stripe-webhooks.ts` with stub functions for all 9 events listed in `contracts/webhook-events.md` (stubs log the event type and return without error — to be filled in per story)
- [X] T009 [P] Update `main/src/app/api/doctors/route.ts` to add `WHERE doctor_profile.subscription_status IN ('active', 'trialing')` filter on public doctor search results (gate visibility on subscription)
- [X] T010 [P] Update `main/src/app/api/appointments/route.ts` (POST) to check `doctor_profile.subscription_status` before allowing booking — return 409 if doctor not subscribed

**Checkpoint**: Foundation ready — DB schema applied, webhook endpoint accepting events, doctor search gated on subscription status. User story implementation can now begin.

---

## Phase 3: User Story 1 — Doctor Subscribes to the Platform (Priority: P1) 🎯 MVP

**Goal**: Verified doctors can select a plan and complete Stripe Checkout to activate their platform subscription. Their account becomes active on payment confirmation.

**Independent Test**: Follow `quickstart.md` Test Scenario 1 — doctor subscribes with test card, subscription record created in DB, doctor appears in patient search.

### Implementation for User Story 1

- [X] T011 [P] [US1] Create `POST /api/stripe/checkout` route in `main/src/app/api/stripe/checkout/route.ts` — handle `type: "subscription"` requests: create/retrieve Stripe Customer, create Checkout Session with `mode: 'subscription'`, `trial_period_days: 14` (first-time only), return `{ url }` (per `contracts/api-endpoints.md`)
- [X] T012 [P] [US1] Create `GET /api/doctor/billing` route in `main/src/app/api/doctor/billing/route.ts` — return current subscription status and available plans (per `contracts/api-endpoints.md`)
- [X] T013 [US1] Implement `handleSubscriptionCreated` in `main/src/lib/stripe-webhooks.ts` — upsert `doctor_subscription` record, update `doctor_profile.subscription_status`, write audit log
- [X] T014 [US1] Implement `handleCheckoutCompleted` (subscription mode) in `main/src/lib/stripe-webhooks.ts` — backup upsert if `customer.subscription.created` delayed
- [X] T015 [US1] Create billing page component `main/src/components/dashboard/doctor/billing/PlanSelector.tsx` — display Monthly and Annual plan cards with prices, savings badge on Annual, "Subscribe" CTA button
- [X] T016 [US1] Create `main/src/components/dashboard/doctor/billing/SubscriptionStatus.tsx` — show current plan name, status badge (Active / Trial / Past Due / Suspended), next billing date, and "Manage Subscription" button
- [X] T017 [US1] Create billing page assembly component `main/src/components/dashboard/doctor/billing/BillingPage.tsx` — conditionally shows `PlanSelector` (if no subscription) or `SubscriptionStatus` (if subscribed)
- [X] T018 [US1] Create doctor billing page at `main/src/app/dashboard/doctor/billing/page.tsx` — server component that fetches billing data and renders `BillingPage`
- [X] T019 [US1] Create post-checkout success page at `main/src/app/dashboard/doctor/billing/success/page.tsx` — confirmation message with CTA to view dashboard
- [X] T020 [US1] Add "Billing" link to the doctor sidebar navigation in `main/src/components/dashboard/Sidebar.tsx`
- [X] T021 [US1] Add redirect in `main/src/middleware.ts` (or proxy): if doctor accesses `/dashboard/doctor/appointments` or `/dashboard/doctor/schedule` and `doctor_profile.subscription_status` is null or `'suspended'`, redirect to `/dashboard/doctor/billing`

**Checkpoint**: US1 fully functional — doctor can subscribe and become active. Test independently using `quickstart.md` Test Scenario 1.

---

## Phase 4: User Story 2 — Doctor Manages Their Subscription (Priority: P2)

**Goal**: Subscribed doctors can access the Stripe Customer Portal to manage their plan, view invoices, update payment method, cancel subscription. Payment failure + grace period + suspension flows are automated via webhooks.

**Independent Test**: Follow `quickstart.md` Test Scenarios 2 and the portal flow — doctor opens portal, updates payment method; simulate payment failure and verify suspension.

### Implementation for User Story 2

- [X] T022 [P] [US2] Create `POST /api/stripe/portal` route in `main/src/app/api/stripe/portal/route.ts` — retrieve doctor's `stripe_customer_id`, create Customer Portal session, return `{ url }` (per `contracts/api-endpoints.md`)
- [X] T023 [P] [US2] Implement `handleSubscriptionUpdated` in `main/src/lib/stripe-webhooks.ts` — update `doctor_subscription` status/period/cancel_at_period_end, sync `doctor_profile.subscription_status`, trigger appointment cancellation + patient notification if status becomes `cancelled` or `unpaid`
- [X] T024 [P] [US2] Implement `handleSubscriptionDeleted` in `main/src/lib/stripe-webhooks.ts` — mark subscription `cancelled`, update `doctor_profile.subscription_status` to `'suspended'`, cancel future unconfirmed appointments, send patient notification emails via `main/src/lib/email.ts`
- [X] T025 [P] [US2] Implement `handleTrialWillEnd` in `main/src/lib/stripe-webhooks.ts` — send trial-ending reminder email to doctor via Resend
- [X] T026 [P] [US2] Implement `handleInvoicePaymentSucceeded` in `main/src/lib/stripe-webhooks.ts` — update subscription `status` to `'active'`, reactivate doctor if previously `past_due`/`suspended`, write audit log
- [X] T027 [P] [US2] Implement `handleInvoicePaymentFailed` in `main/src/lib/stripe-webhooks.ts` — update subscription `status` to `'past_due'`, send payment failure email to doctor, write audit log
- [X] T028 [US2] Add "Manage Subscription" button to `SubscriptionStatus.tsx` that POSTs to `/api/stripe/portal` and redirects to the returned URL
- [X] T029 [US2] Add billing email templates to `main/src/lib/email.ts`: `sendPaymentFailureEmail(doctor)`, `sendTrialEndingEmail(doctor)`, `sendSubscriptionCancelledEmail(doctor)`

**Checkpoint**: US2 fully functional — doctors can manage subscriptions; payment failure and suspension flows work automatically. Test using `quickstart.md` Test Scenario 2.

---

## Phase 5: User Story 3 — Patient Pays for a Consultation When Booking (Priority: P3)

**Goal**: Patients are shown the consultation fee before booking and must complete payment to confirm the appointment. Appointments only transition to "Confirmed" on payment capture via webhook.

**Independent Test**: Follow `quickstart.md` Test Scenarios 3 and 4 — patient books a consultation, pays, appointment is confirmed; test with a declined card to verify no appointment is created.

### Implementation for User Story 3

- [X] T030 [P] [US3] Create `POST /api/payments/consultation/[appointmentId]/route.ts` — verify caller is the patient on the appointment, create/retrieve Stripe Customer for patient, create `consultation_payment` record with `status: 'pending'`, create Checkout Session with `mode: 'payment'` and `metadata.appointment_id`, return `{ checkoutUrl, paymentId }` (per `contracts/api-endpoints.md`)
- [X] T031 [P] [US3] Implement `handleCheckoutCompleted` (payment mode) in `main/src/lib/stripe-webhooks.ts` — find `consultation_payment` by `metadata.appointment_id`, update `status` to `'succeeded'`, set `stripe_payment_intent_id`, update `appointment.status` to `'confirmed'`, send confirmation emails to patient and doctor
- [X] T032 [P] [US3] Implement `handleCheckoutExpired` in `main/src/lib/stripe-webhooks.ts` — update `consultation_payment.status` to `'failed'`, update appointment status to `'cancelled'` or delete
- [X] T033 [US3] Update appointment booking flow in `main/src/app/api/appointments/route.ts` (POST) — create appointment with `status: 'pending_payment'`, call consultation payment initiation, return `{ appointmentId, status: 'pending_payment', checkoutUrl, amount, currency }` in response
- [X] T034 [P] [US3] Create `PaymentSummary.tsx` component in `main/src/components/dashboard/patient/booking/PaymentSummary.tsx` — displays doctor name, date/time, consultation type, and fee; shows "Proceed to Payment" CTA
- [X] T035 [P] [US3] Create `PaymentStatus.tsx` component in `main/src/components/dashboard/patient/booking/PaymentStatus.tsx` — shows success/failure message after Stripe redirect with appointment details
- [X] T036 [US3] Add payment confirmation email template to `main/src/lib/email.ts`: `sendConsultationPaymentReceiptEmail(patient, appointment, amount)` and `sendAppointmentConfirmedEmailToDoctor(doctor, appointment)`

**Checkpoint**: US3 fully functional — patient pays at booking, appointment confirmed by webhook. Test using `quickstart.md` Test Scenarios 3 and 4.

---

## Phase 6: User Story 4 — Patient Receives a Refund for a Cancelled Appointment (Priority: P4)

**Goal**: Automatic refunds are issued when a doctor cancels (any time) or a patient cancels more than 24 hours before the appointment. No refund within 24 hours of the appointment.

**Independent Test**: Follow `quickstart.md` Test Scenarios 5 and 6 — verify all three refund scenarios (doctor cancel, patient cancel outside/inside 24h window).

### Implementation for User Story 4

- [X] T037 [P] [US4] Create `POST /api/payments/consultation/[appointmentId]/refund/route.ts` — accept `{ reason }`, look up `consultation_payment`, call Stripe Refunds API with `payment_intent`, update `consultation_payment.refund_amount`, `refund_reason`, `stripe_refund_id`, write audit log
- [X] T038 [P] [US4] Implement `handleRefundUpdated` in `main/src/lib/stripe-webhooks.ts` — update `consultation_payment.status` to `'refunded'` and set `refunded_at` when Stripe confirms refund succeeded; log failures for admin review
- [X] T039 [US4] Update the doctor appointment cancellation handler in `main/src/app/api/appointments/[id]/route.ts` (PATCH/DELETE) — if appointment has a `consultation_payment` with `status: 'succeeded'`, call the refund route with `reason: 'doctor_cancelled'` before completing the cancellation
- [X] T040 [US4] Update the patient appointment cancellation handler — check if appointment is > 24 hours away; if yes, call refund route with `reason: 'patient_cancelled'`; if no, skip refund and return policy message in response
- [X] T041 [P] [US4] Add refund email templates to `main/src/lib/email.ts`: `sendRefundConfirmationEmail(patient, appointment, refundAmount)` and `sendDoctorCancellationNotificationEmail(doctor, patient, appointment)`

**Checkpoint**: US4 fully functional — all refund scenarios work correctly. Test using `quickstart.md` Test Scenarios 5 and 6.

---

## Phase 7: User Story 5 — Admin Views Subscription and Revenue Analytics (Priority: P5)

**Goal**: Admins can view subscription MRR, consultation revenue, failed payments, and subscription status breakdown on the admin analytics dashboard.

**Independent Test**: Follow `quickstart.md` Test Scenario 7 — verify admin dashboard payment section shows accurate metrics after running previous test scenarios.

### Implementation for User Story 5

- [X] T042 [P] [US5] Create `GET /api/admin/analytics/payments` route in `main/src/app/api/admin/analytics/payments/route.ts` — aggregate subscription counts by status, MRR calculation, consultation revenue totals, refund totals, failed payment list, and subscription table (per `contracts/api-endpoints.md`)
- [X] T043 [P] [US5] Create `PaymentMetrics.tsx` component in `main/src/components/dashboard/admin/analytics/PaymentMetrics.tsx` — cards for MRR, active subscriptions, consultation revenue, failed payments count; a subscriptions table with doctor name, plan, status, next renewal date; a failed payments list
- [X] T044 [US5] Integrate `PaymentMetrics.tsx` into the existing admin analytics page at `main/src/app/dashboard/admin/analytics/page.tsx` — add as a new section below existing charts

**Checkpoint**: US5 fully functional — admin sees real-time payment and subscription analytics.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Security hardening, audit logging, idempotency verification, and environment variable documentation.

- [X] T045 [P] Add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_MONTHLY_PRICE_ID`, `STRIPE_ANNUAL_PRICE_ID` to the Azure Key Vault CSI driver manifest in `k8s/secret-provider-class.yaml` (N/A — no k8s/ directory in this project)
- [X] T046 [P] Update `README.md` environment variables section with the 5 new Stripe environment variables and their descriptions (N/A — no project README; env vars documented in `.env.example`)
- [X] T047 [P] Add `requireDoctor` guard to `POST /api/stripe/checkout` (subscription type) and `POST /api/stripe/portal` to prevent patients from accessing doctor billing endpoints
- [X] T048 [P] Add `requirePatient` guard to `POST /api/payments/consultation/[appointmentId]` to prevent doctors from initiating patient payment flows
- [X] T049 Audit all webhook handlers in `main/src/lib/stripe-webhooks.ts` for idempotency — verify each handler checks existing state before writing (prevents double-processing on Stripe retry delivery)
- [X] T050 [P] Update CSP headers in `main/next.config.ts` to allow `js.stripe.com` and `hooks.stripe.com` in `script-src` and `connect-src` (required for Stripe Checkout embedded components if any are added later)
- [ ] T051 Run `quickstart.md` full validation: complete all 7 test scenarios end-to-end in Stripe test mode and verify zero regressions on existing features

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 (Stripe client must exist before routes are created) — **BLOCKS all user stories**
- **User Stories (Phases 3–7)**: All depend on Foundational phase
  - US1 (Phase 3) is a prerequisite for US2 and US3 (subscription must exist before management and patient payment)
  - US3 (Phase 5) is a prerequisite for US4 (payment must exist before refund)
  - US5 (Phase 7) depends on data from US1–US4 but can be implemented in parallel (analytics are read-only)
- **Polish (Phase 8)**: Depends on all user stories being complete

### User Story Dependencies

- **US1 (P1)**: Starts after Foundational — no dependency on other stories
- **US2 (P2)**: Starts after US1 (subscription management requires a subscription to exist)
- **US3 (P3)**: Can start in parallel with US2 after Foundational (consultation payment is independent of subscription management)
- **US4 (P4)**: Starts after US3 (refunds require paid consultations to exist)
- **US5 (P5)**: Can start after Foundational (analytics are read-only; can be built with test data from other stories)

### Within Each User Story

- API/webhook handlers before UI components
- Database operations before email notifications
- Each story complete and independently tested before moving to next priority

### Parallel Opportunities

- T002 and T003 (Phase 1) can run in parallel
- T004–T010 within Foundational can be parallelized across different files
- Within each US phase, tasks marked [P] can run in parallel (different files, no conflicts)
- US2 and US3 can be worked on in parallel by different developers after US1 is complete
- US5 analytics can begin in parallel with US3/US4

---

## Parallel Example: User Story 1

```bash
# Parallel API + UI work after Foundation:
Task: T011 — POST /api/stripe/checkout (subscription mode)
Task: T012 — GET /api/doctor/billing
Task: T015 — PlanSelector.tsx component
Task: T016 — SubscriptionStatus.tsx component

# Sequential after T015 and T016:
Task: T017 — BillingPage.tsx (composes T015 + T016)
Task: T018 — billing/page.tsx (uses T017)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (install Stripe, create client)
2. Complete Phase 2: Foundational (DB schema, webhook skeleton, doctor search gate)
3. Complete Phase 3: US1 — Doctor subscription checkout + activation
4. **STOP and VALIDATE**: Doctor can subscribe, go live, appear in search
5. Deploy to staging with Stripe test mode

### Incremental Delivery

1. Setup + Foundational → Infrastructure ready
2. US1 → Doctors can subscribe → **First SaaS revenue possible**
3. US2 → Doctors can self-manage subscriptions → Reduces support load
4. US3 → Patients pay for consultations → **Consultation revenue stream active**
5. US4 → Automatic refunds → Platform trustworthy for patients
6. US5 → Admin revenue visibility → Business can track metrics

### Notes

- Stripe test mode (`sk_test_...`) throughout development — never use live keys locally
- Use Stripe CLI `stripe listen` for local webhook testing
- All webhook handlers must be idempotent — double-check before marking complete
- Stripe Checkout hosted page handles all PCI compliance — never build a custom card form
- `doctor_profile.subscription_status` is the fast-path gate — keep it in sync via webhooks
