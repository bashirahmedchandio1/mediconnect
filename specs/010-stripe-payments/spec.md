# Feature Specification: Stripe Payment Integration

**Feature Branch**: `010-stripe-payments`
**Created**: 2026-04-08
**Status**: Draft
**Input**: Stripe payment integration for Doctor subscriptions and Patient consultation payments. Doctors purchase a platform subscription (SaaS model). Patients are free to register but pay per consultation.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Doctor Subscribes to the Platform (Priority: P1)

A verified doctor wants to start accepting patients on MediConnect. Before they can go live and appear in patient search results, they must purchase a platform subscription. The doctor visits their billing page, selects a plan (Monthly or Annual), and is taken through a secure payment flow. Once payment is confirmed, their account is marked as subscribed, they appear in search results, and they can begin accepting appointments.

**Why this priority**: This is the platform's primary revenue stream. No subscription system means no SaaS income. It also gates platform access for doctors — only paying doctors should be active and visible to patients. This is P1 because all other payment stories depend on doctors being active and subscription-gated access being enforced.

**Independent Test**: Can be fully tested by logging in as a verified doctor with no active subscription, navigating to the billing page, selecting a plan, completing checkout with a Stripe test card, and verifying the doctor now appears in patient search results and can accept appointments.

**Acceptance Scenarios**:

1. **Given** a verified doctor has no active subscription, **When** they view their dashboard, **Then** they see a "Subscribe to Go Live" prompt with plan options and cannot accept new appointments.
2. **Given** a doctor is on the billing page, **When** they select a plan and click "Subscribe", **Then** they are redirected to a secure hosted checkout page showing the correct plan name, price, and trial information.
3. **Given** a doctor completes the checkout with a valid payment method, **When** the payment is confirmed, **Then** their account becomes active, they appear in patient search results, and they receive a subscription confirmation email.
4. **Given** a doctor with an active subscription, **When** a patient views the doctor directory, **Then** the doctor is listed with an "Active" status and can be booked.
5. **Given** a doctor without an active subscription, **When** a patient tries to book an appointment, **Then** the booking is rejected with a clear message ("Doctor is not currently accepting patients").

---

### User Story 2 — Doctor Manages Their Subscription (Priority: P2)

An active doctor wants to manage their platform subscription — view their current plan, billing history, update their payment method, upgrade to an annual plan, or cancel. The doctor visits their billing settings and can access a self-service portal to handle all subscription management without contacting support.

**Why this priority**: Self-service subscription management reduces support burden and is expected by paying SaaS customers. Without it, doctors would need to contact support for every billing change. It is P2 because subscription management requires an active subscription to exist (P1 must come first).

**Independent Test**: Can be fully tested by logging in as a subscribed doctor, navigating to the billing page, opening the subscription management portal, updating a payment method to a new test card, and verifying the change is reflected. Then simulate a payment failure webhook and verify the grace period + suspension flow.

**Acceptance Scenarios**:

1. **Given** a subscribed doctor visits their billing page, **When** the page loads, **Then** they see their current plan name, next billing date, subscription status, and a "Manage Subscription" button.
2. **Given** a doctor clicks "Manage Subscription", **When** the portal opens, **Then** they can view invoices, update their payment method, switch between Monthly and Annual plans, and cancel their subscription.
3. **Given** a doctor cancels their subscription in the portal, **When** the cancellation is confirmed, **Then** the subscription is set to cancel at end of the current billing period, the doctor remains active until that date, and they receive a cancellation confirmation email.
4. **Given** a doctor's subscription reaches the end of the cancelled billing period, **When** the period ends, **Then** the doctor is deactivated, removed from patient search results, and future unconfirmed appointments are cancelled with patients notified.
5. **Given** a doctor's payment fails on renewal, **When** the payment fails, **Then** the doctor receives an immediate email notification and has a 7-day grace period to update their payment method before their account is suspended.
6. **Given** a doctor updates their payment method during the grace period, **When** the outstanding invoice is retried and succeeds, **Then** their account remains fully active with no interruption.

---

### User Story 3 — Patient Pays for a Consultation When Booking (Priority: P3)

A patient wants to book a video or chat consultation with a doctor. When the patient selects an available time slot and confirms their booking details, they are shown the consultation fee and directed to complete payment. On successful payment, the appointment is confirmed, the doctor is notified, and the patient receives a booking confirmation with a payment receipt.

**Why this priority**: Consultation payments are the second revenue stream. P3 because it depends on active, subscribed doctors existing (P1). It is the core patient-facing transaction and directly enables doctor earnings.

**Independent Test**: Can be fully tested by logging in as a patient, selecting an active subscribed doctor, choosing an available time slot, completing payment with a Stripe test card, and verifying the appointment appears as "Confirmed" in both the patient dashboard and the doctor's appointment queue.

**Acceptance Scenarios**:

1. **Given** a patient is on the booking confirmation page, **When** they review the booking, **Then** they see the doctor's name, appointment date/time, consultation type (video/chat), and the exact consultation fee before any payment is requested.
2. **Given** a patient clicks "Proceed to Payment", **When** the checkout session opens, **Then** they see the same booking summary and fee in the hosted checkout before entering payment details.
3. **Given** a patient completes payment with a valid payment method, **When** the payment is captured, **Then** the appointment status changes to "Confirmed", the doctor receives a notification, and the patient receives an email confirmation with a payment receipt.
4. **Given** a patient's payment fails during checkout, **When** they return to the platform, **Then** the appointment is not created, the time slot remains available, and they are shown a clear payment failure message with the option to retry.
5. **Given** a patient abandons the checkout without paying, **When** the checkout session expires, **Then** the appointment is not confirmed and the time slot is released back to availability within 30 minutes.
6. **Given** a patient tries to pay for the same appointment twice (e.g., via back button), **When** the second payment attempt is made, **Then** it is rejected and only one charge is applied.

---

### User Story 4 — Patient Receives a Refund for a Cancelled Appointment (Priority: P4)

A patient's confirmed paid appointment is cancelled — either by the patient (before the 24-hour cancellation cutoff) or by the doctor at any time. The system automatically processes the appropriate refund to the original payment method and notifies both parties by email.

**Why this priority**: An automatic, reliable refund policy is required for a healthcare platform operating at scale. Manual refund handling damages patient trust and increases support volume. P4 because it depends on consultation payments existing (P3).

**Independent Test**: Can be fully tested by creating a confirmed paid appointment, cancelling it as the patient (before the 24-hour cutoff), verifying a full refund is issued and both parties receive email notifications. Then repeat with a doctor-initiated cancellation and with a patient cancellation inside the 24-hour window.

**Acceptance Scenarios**:

1. **Given** a patient has a confirmed paid appointment more than 24 hours away, **When** they cancel it, **Then** a full refund is automatically issued to their original payment method and they receive a refund confirmation email.
2. **Given** a patient cancels an appointment less than 24 hours before the scheduled time, **When** the cancellation is processed, **Then** no refund is issued, the patient is clearly informed of the no-refund policy, and the appointment status updates to "Cancelled — No Refund".
3. **Given** a doctor cancels a confirmed appointment at any time, **When** the cancellation is processed, **Then** a full automatic refund is issued to the patient regardless of timing, and both parties receive email notifications.
4. **Given** a refund has been processed, **When** the patient views their appointment history, **Then** they see the refund status ("Refund Processed") alongside the original payment amount and the refund timestamp.

---

### User Story 5 — Admin Views Subscription and Revenue Analytics (Priority: P5)

An admin wants to monitor the platform's payment health — active doctor subscriptions, monthly recurring revenue (MRR), consultation revenue, payment failures, and churn. This data is available on the admin analytics dashboard without manual reporting.

**Why this priority**: Revenue visibility is essential for business operations and investor reporting. P5 because all payment data requires prior stories to generate it.

**Independent Test**: Can be fully tested by navigating to the admin analytics page and verifying that subscription MRR, active subscriber count, consultation revenue totals, and failed payment counts are displayed and accurately reflect the current platform state.

**Acceptance Scenarios**:

1. **Given** an admin visits the analytics dashboard, **When** the payment section loads, **Then** they see: total MRR, active subscription count, consultation revenue this month, total revenue this month, failed payment count, and churn count.
2. **Given** an admin selects a date range, **When** the filter is applied, **Then** all revenue metrics update to reflect the selected period.
3. **Given** a doctor's subscription payment fails, **When** the admin views the payment health section, **Then** the failed payment is listed with the doctor's name, failed amount, and date.
4. **Given** the admin views the subscriptions table, **When** it loads, **Then** each row shows: doctor name, plan, billing interval, next renewal date, subscription status (Active / Trial / Past Due / Cancelled).

---

### Edge Cases

- What happens when Stripe is temporarily unavailable during a checkout attempt?
- What happens if a doctor subscribes while still pending admin verification?
- What happens if a patient has a confirmed paid appointment when the doctor's subscription lapses before the appointment date?
- What if a webhook event arrives out of order (e.g., a cancellation event arrives before the creation event)?
- What if a doctor has exhausted all Stripe retry attempts and the subscription moves to "unpaid" status?
- What if a patient clicks "Pay" multiple times before the redirect completes?
- What happens when a refund is initiated for a payment that is still in a pending settlement state?
- How does the trial-to-paid conversion work when the doctor has no card on file at trial end?

---

## Requirements *(mandatory)*

### Functional Requirements

**Doctor Subscription**

- **FR-001**: The platform MUST offer at least two subscription plans — Monthly and Annual — with the Annual plan priced at a discount compared to 12× Monthly.
- **FR-002**: First-time doctor subscribers MUST receive a 14-day free trial; the trial period MUST NOT require payment information upfront.
- **FR-003**: Doctors MUST complete subscription checkout through a hosted PCI-compliant payment page — no raw card data enters the platform servers.
- **FR-004**: A doctor's ability to appear in patient search results and accept bookings MUST be gated on having an active or trialing subscription.
- **FR-005**: Doctors MUST be notified by email within minutes of a payment failure, with a direct link to update their payment method.
- **FR-006**: Doctors MUST have a minimum 7-day grace period after a payment failure before their account is suspended.
- **FR-007**: When a doctor account is suspended for non-payment, all future unconfirmed appointments MUST be automatically cancelled and affected patients notified.
- **FR-008**: Doctors MUST be able to cancel their subscription with access continuing until the end of the current paid billing period.
- **FR-009**: Doctors MUST be able to self-service their billing — view invoices, update payment method, switch plans — via a hosted self-service portal without contacting support.
- **FR-010**: When a previously suspended doctor successfully pays their overdue invoice, their account MUST be automatically reactivated without admin intervention.

**Patient Consultation Payment**

- **FR-011**: Patients MUST be shown the exact consultation fee before being redirected to payment — no undisclosed charges.
- **FR-012**: Patients MUST complete consultation payment through a hosted PCI-compliant checkout.
- **FR-013**: An appointment MUST NOT transition to "Confirmed" status until the corresponding payment is successfully captured.
- **FR-014**: Patients MUST receive an email confirmation and payment receipt immediately after a successful payment.
- **FR-015**: The system MUST automatically issue a full refund when a doctor cancels a confirmed appointment, regardless of cancellation timing.
- **FR-016**: The system MUST automatically issue a full refund when a patient cancels more than 24 hours before the appointment scheduled time.
- **FR-017**: No refund MUST be issued when a patient cancels within 24 hours of the appointment, with a clear policy notice shown at booking time.
- **FR-018**: The system MUST prevent duplicate charges for the same appointment through idempotency controls.

**General & Compliance**

- **FR-019**: All payment lifecycle events (subscription created/renewed/failed/cancelled, payment captured/refunded) MUST be recorded in the platform's audit log.
- **FR-020**: All Stripe webhook processing MUST be idempotent — receiving the same event twice MUST NOT cause duplicate state changes or double refunds.
- **FR-021**: Admins MUST have a real-time view of subscription MRR, consultation revenue, failed payments, and subscription status breakdown in the analytics dashboard.

### Key Entities

- **Subscription**: Represents a doctor's active SaaS subscription. Tracks the external subscription identifier, plan identifier, billing interval, status (trialing / active / past_due / cancelled / unpaid), the current period start and end dates, and whether the subscription is scheduled to cancel at period end.
- **ConsultationPayment**: Represents a single patient payment for one appointment. Tracks the payment amount, currency, payment status (pending / succeeded / failed / refunded), refund amount, the associated appointment, and the timestamp of each state transition.
- **SubscriptionPlan**: Represents the available subscription tiers offered to doctors — name, billing interval (monthly / annual), price, trial period, and active/inactive flag.
- **BillingEvent**: An immutable audit record of every payment event (charge attempt, payment succeeded, refund issued, subscription state change) linked to a user, for compliance and traceability.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Doctors can complete the full subscription checkout in under 3 minutes from landing on the billing page to receiving an email confirmation.
- **SC-002**: Patients can complete consultation payment as part of the booking flow in under 2 minutes without requiring support intervention.
- **SC-003**: 100% of appointments with status "Confirmed" have a corresponding successful payment record — zero appointments confirmed without payment capture.
- **SC-004**: Refunds for doctor-cancelled appointments are processed automatically within 60 seconds of the cancellation being confirmed, with no manual admin action required.
- **SC-005**: Payment webhook processing completes within 5 seconds of receipt, ensuring appointment and subscription states are updated without perceptible delay.
- **SC-006**: Zero duplicate charges or double refunds occur from Stripe webhook retry events.
- **SC-007**: Doctor subscription suspensions after payment failure occur automatically within the 7-day grace period — zero cases require manual admin suspension.
- **SC-008**: Admin revenue dashboard reflects payment transactions within 2 minutes of completion.

---

## Assumptions

- Stripe is the exclusive payment processor for v1. No PayPal, bank transfer, or third-party wallets require special configuration (Stripe's Payment Element may surface wallets automatically based on region).
- The platform targets USD as the sole currency for v1. Multi-currency support is out of scope.
- Subscription plans (Products and Prices) are defined and managed directly in the Stripe Dashboard; the application reads plan data from Stripe's API rather than maintaining a separate plans database table.
- The existing `appointment`, `doctor_profile`, and `user` tables will be extended with payment-related fields rather than restructured.
- Consultation refunds are full-amount only for v1 — partial refunds are out of scope.
- Insurance billing and insurance integrations are explicitly out of scope for v1. All payments are direct patient-to-platform.
- The existing transactional email service (Resend) is reused for payment-related notifications.
- The existing `audit_log` table is extended to cover payment events — no separate payment audit store is required.
- Doctors who are pending admin verification cannot subscribe — the subscription flow is gated behind verified status.
- The 14-day free trial applies to a doctor's first subscription only. Re-subscribing after cancellation does not grant a second trial.
- The platform acts as the merchant of record; doctors do not receive direct Stripe payouts in v1 (consultation fees accumulate on the platform and are settled to doctors separately, out of scope for this feature).
