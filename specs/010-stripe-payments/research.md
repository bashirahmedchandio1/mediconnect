# Research: Stripe Payment Integration

**Feature**: 010-stripe-payments
**Date**: 2026-04-08

---

## Decision 1: Stripe Product Selection for Doctor Subscriptions

**Decision**: Use Stripe Billing (Subscriptions API) combined with Checkout Sessions (`mode: 'subscription'`).

**Rationale**:
- Stripe Billing handles all recurring revenue complexity: proration, dunning, trial management, invoice generation, and renewal logic — none of which should be built manually.
- Checkout Sessions in `subscription` mode handles the first payment, trial management, and SCA (Strong Customer Authentication) compliance automatically.
- The Stripe Customer Portal provides self-service subscription management (plan changes, cancellation, payment method updates) with zero custom UI required.
- This is the recommended pattern per Stripe's SaaS guide and telemedicine platforms (Sesame, Zocdoc-style SaaS backends) universally use subscription billing for provider-side fees.

**Alternatives considered**:
- Raw PaymentIntents with manual renewal logic: Rejected — would require building dunning, retry logic, invoice generation, and trial handling from scratch. High complexity, high compliance risk.
- Stripe Connect marketplace model (doctor as connected account receiving payouts): Rejected for v1 because the platform is the merchant of record. Connect adds KYC/onboarding complexity. Deferred to future version when doctor payouts are introduced.

---

## Decision 2: Stripe Product Selection for Patient Consultation Payments

**Decision**: Use Stripe Checkout Sessions (`mode: 'payment'`) for consultation payments.

**Rationale**:
- Checkout Sessions are the recommended integration for one-time payments. They are PCI-compliant, support all major payment methods (cards, wallets), and handle 3D Secure / SCA automatically.
- Using `payment_intent_data.capture_method: 'automatic'` is sufficient for consultations — funds are captured at booking time.
- The hosted Checkout page reduces PCI scope to SAQ A (the simplest level) since no card data touches the platform's servers.
- Idempotency: each Checkout Session is tied to one appointment — prevents double charging.

**Alternatives considered**:
- Payment Element with custom UI: Rejected for v1 — adds frontend complexity (Stripe.js, Elements, custom form) without meaningful UX benefit over hosted Checkout for a booking flow.
- PaymentIntents directly (server-side): Rejected — Checkout Sessions are the recommended path and provide the hosted UI, automatic payment method selection, and SCA handling.

---

## Decision 3: Webhook Architecture

**Decision**: Single `/api/stripe/webhook` route that receives all Stripe events, validates the signature, and routes to per-event-type handler functions. All handlers are idempotent.

**Rationale**:
- Stripe webhooks are the authoritative source of truth for payment state. All state changes (subscription activation, appointment confirmation, refund completion) MUST be driven by webhooks, not by redirect callbacks — redirects can fail.
- Idempotency is achieved by checking if the event has already been processed before making state changes (check `consultation_payment.stripe_payment_intent_id` or `doctor_subscription.stripe_subscription_id` already exists with that state).
- Single endpoint simplifies infrastructure (one webhook URL to register in Stripe Dashboard, one signing secret).
- Signature verification with `stripe.webhooks.constructEvent()` prevents spoofed events.

**Key events to handle**:

| Event | Handler Action |
|---|---|
| `checkout.session.completed` | For `mode: 'payment'` → mark `consultation_payment` succeeded, confirm appointment. For `mode: 'subscription'` → mark subscription active (backup to `customer.subscription.created`). |
| `customer.subscription.created` | Create `doctor_subscription` record, mark doctor as active if verified. |
| `customer.subscription.updated` | Update `doctor_subscription.status`, `current_period_end`, `cancel_at_period_end`. |
| `customer.subscription.deleted` | Mark subscription cancelled, deactivate doctor, cancel future appointments, notify patients. |
| `customer.subscription.trial_will_end` | Send email to doctor 3 days before trial ends prompting them to add a payment method. |
| `invoice.payment_succeeded` | Update `doctor_subscription.status` to `active`, record billing event. |
| `invoice.payment_failed` | Update `doctor_subscription.status` to `past_due`, send payment failure email to doctor. |
| `charge.refund.updated` | Update `consultation_payment.refund_status` and notify patient. |

**Alternatives considered**:
- Multiple webhook endpoints per event type: Rejected — operational overhead without benefit.
- Polling Stripe API instead of webhooks: Rejected — unreliable, adds latency, not recommended by Stripe.

---

## Decision 4: Doctor Subscription Gating (Access Control)

**Decision**: Gate doctor visibility and appointment acceptance on `doctor_subscription.status IN ('trialing', 'active')`. Check is performed in:
1. The patient-facing doctor search API (`/api/doctors`) — filters to only return subscribed doctors.
2. The appointment booking API (`/api/appointments`) — rejects booking if doctor is not subscribed.
3. The Next.js middleware/proxy — redirects doctors to the billing page if they have no active subscription and try to access appointment management.

**Rationale**:
- Filtering at the API layer (search + booking) ensures patients never see or interact with unsubscribed doctors regardless of UI state.
- The middleware redirect prevents unsubscribed doctors from wasting time configuring availability when they have no active subscription.
- Checking subscription status by joining `doctor_subscription` table (not by fetching from Stripe API live) keeps latency low and avoids Stripe rate limits.

---

## Decision 5: Refund Policy Implementation

**Decision**: Automatic refunds are triggered server-side via Stripe Refunds API when:
1. A doctor cancels a confirmed appointment → full refund regardless of timing.
2. A patient cancels more than 24 hours before the scheduled time → full refund.
3. No refund is issued for patient cancellations within 24 hours.

Refund logic lives in the appointment cancellation handler (`/api/appointments/[id]`), which calls Stripe's Refund API and then updates `consultation_payment.refund_status`.

**Rationale**:
- Automatic refunds eliminate manual admin work and match industry expectations (Sesame, Zocdoc, and similar platforms all offer automatic doctor-cancellation refunds).
- The 24-hour patient cancellation window is a standard telemedicine policy that protects doctor time.
- Refund status is tracked locally in `consultation_payment.refund_status` and confirmed via `charge.refund.updated` webhook.

---

## Decision 6: Stripe Customer ID Management

**Decision**: Each doctor and each patient gets a Stripe Customer ID stored in the database:
- `doctor_subscription.stripe_customer_id` for doctors
- `consultation_payment` references `appointment.patient_id` → patient's Stripe customer ID stored in `user.stripe_customer_id` (new field on user table)

**Rationale**:
- Storing the Stripe Customer ID locally avoids repeated Stripe API calls to look up the customer.
- Using a Customer object for patients enables payment method reuse and future recurring payment features.
- A single Customer per user (not per payment) is the Stripe-recommended approach.

---

## Decision 7: Subscription Plans — Stripe Dashboard vs. Database

**Decision**: Subscription plans (Products + Prices) are defined in the Stripe Dashboard. The application reads the two Price IDs from environment variables (`STRIPE_MONTHLY_PRICE_ID`, `STRIPE_ANNUAL_PRICE_ID`) rather than maintaining a plans database table.

**Rationale**:
- Stripe is the source of truth for pricing. Duplicating price data in the database creates sync risk.
- For v1 with only two fixed plans, environment variables are sufficient. A dynamic plans table is premature.
- Price changes (e.g., a price increase) are made in the Stripe Dashboard and take effect at next renewal — no database migration required.

---

## Decision 8: Free Trial Implementation

**Decision**: Use Stripe's built-in trial mechanism via `subscription_data.trial_period_days: 14` in the Checkout Session. No payment method is required during trial.

**Rationale**:
- Stripe natively supports trials without payment method (card-not-required trial). This reduces friction for doctor onboarding.
- The `customer.subscription.trial_will_end` event (fires 3 days before trial end) is used to send a reminder email prompting the doctor to add a payment method.
- After trial ends without a payment method, Stripe automatically cancels the subscription — the webhook handler then deactivates the doctor account.

---

## Industry Research: Telemedicine Payment Patterns

Researched patterns from Sesame Care, Zocdoc, MDLive, and similar platforms:

1. **Doctor-side SaaS fees**: Sesame charges doctors a flat monthly membership. Zocdoc uses a per-booking fee model. MDLive uses provider organization contracts. For a direct-to-doctor SaaS, flat subscription (Monthly/Annual) with a free trial is the most common and lowest-friction approach.

2. **Patient consultation payments**: Sesame collects payment at booking time (upfront, before the appointment). This is the industry standard for self-pay telemedicine — it confirms patient intent and protects doctor time. Some platforms (DrChrono, etc.) use post-visit billing, but upfront is simpler and more common.

3. **Refund policies**: Virtually all telemedicine platforms offer full refunds for doctor-cancelled appointments. Patient cancellation windows range from 2–24 hours before the appointment for full refunds. The 24-hour window is standard.

4. **Subscription dunning**: Stripe's built-in Smart Retries and dunning emails (via Stripe Billing) handle most payment failure scenarios. The typical grace period is 3–7 days. Setting `collection_method: 'charge_automatically'` with Stripe's smart retry logic is the recommended approach.

5. **PCI compliance**: All telemedicine platforms use Stripe-hosted Checkout or the Payment Element to avoid handling raw card data. SAQ A or SAQ A-EP compliance is standard. No platform at this scale builds a custom card capture form.
