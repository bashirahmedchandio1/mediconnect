# Webhook Event Contracts: Stripe Payment Integration

**Feature**: 010-stripe-payments
**Date**: 2026-04-08

All webhook events are received at `POST /api/stripe/webhook` and must be:
1. Verified via `stripe.webhooks.constructEvent(rawBody, signature, STRIPE_WEBHOOK_SECRET)`
2. Processed idempotently (duplicate delivery of same event must not cause duplicate state changes)
3. Acknowledged with HTTP 200 before processing (to prevent Stripe timeout retries)

---

## Subscription Lifecycle Events

### `customer.subscription.created`

Fired when a new Stripe subscription is created (including trial subscriptions).

**Action**:
1. Upsert `doctor_subscription` record with `status`, `current_period_start`, `current_period_end`, `trial_ends_at`.
2. If `status === 'trialing'` or `status === 'active'`: Update `doctor_profile.subscription_status` to match.
3. Write audit log: `{ action: 'subscription.created', resource: 'doctor_subscription', userId: doctorId }`.

**Idempotency**: Check if `doctor_subscription.stripe_subscription_id` already exists before inserting.

---

### `customer.subscription.updated`

Fired when subscription status, plan, or period changes.

**Action**:
1. Update `doctor_subscription` row matching `stripe_subscription_id`: `status`, `current_period_end`, `cancel_at_period_end`, `plan_interval` (if plan changed), `stripe_price_id`.
2. Update `doctor_profile.subscription_status` to reflect new status:
   - `trialing` → `'trialing'`
   - `active` → `'active'`
   - `past_due` → `'past_due'`
   - `cancelled` / `unpaid` → `'suspended'`
3. If status changed to `cancelled` or `unpaid`: Cancel all future unconfirmed appointments for this doctor; send patient notification emails.
4. Write audit log.

**Idempotency**: Use `updated_at` or compare current DB status before writing.

---

### `customer.subscription.deleted`

Fired when a subscription is permanently cancelled (end of period or immediate).

**Action**:
1. Update `doctor_subscription.status` to `'cancelled'`, set `cancelled_at`.
2. Update `doctor_profile.subscription_status` to `'suspended'`.
3. Remove doctor from active search results (handled by subscription_status gate).
4. Cancel all future `pending` or `confirmed` appointments for this doctor; send patient notification emails.
5. Write audit log.

---

### `customer.subscription.trial_will_end`

Fired 3 days before the trial period ends.

**Action**:
1. Send email to doctor via Resend: "Your MediConnect trial ends in 3 days. Add a payment method to stay active."
2. Include a direct link to `/dashboard/doctor/billing`.
3. Write audit log.

---

### `invoice.payment_succeeded`

Fired when a subscription invoice is paid (initial payment or renewal).

**Action**:
1. Update `doctor_subscription.status` to `'active'`.
2. Update `doctor_profile.subscription_status` to `'active'`.
3. If doctor was previously `past_due` or `suspended`: Reactivate doctor (restore search visibility).
4. Write audit log: `{ action: 'subscription.renewed', resource: 'doctor_subscription' }`.

**Idempotency**: Check invoice ID or current status before writing.

---

### `invoice.payment_failed`

Fired when a subscription renewal payment fails.

**Action**:
1. Update `doctor_subscription.status` to `'past_due'`.
2. Update `doctor_profile.subscription_status` to `'past_due'`.
3. Send payment failure email to doctor via Resend with a link to update their payment method.
4. Write audit log: `{ action: 'subscription.payment_failed', resource: 'doctor_subscription' }`.

**Note**: Stripe Smart Retries will automatically retry the payment. The doctor remains `past_due` (not suspended) for the duration of the grace period. Suspension occurs via `customer.subscription.updated` when Stripe moves the subscription to `unpaid` after all retries are exhausted.

---

## Consultation Payment Events

### `checkout.session.completed` (mode: `payment`)

Fired when a patient completes the consultation checkout.

**Action**:
1. Extract `metadata.appointment_id` from the session.
2. Update `consultation_payment.status` to `'succeeded'`.
3. Set `consultation_payment.stripe_payment_intent_id` from `session.payment_intent`.
4. Update `appointment.status` from `'pending_payment'` to `'confirmed'`.
5. Send appointment confirmation email to patient (with receipt) and notification to doctor.
6. Write audit log: `{ action: 'payment.succeeded', resource: 'consultation_payment' }`.

**Idempotency**: Check `consultation_payment.status` — if already `'succeeded'`, skip all actions and return 200.

---

### `checkout.session.expired` (mode: `payment`)

Fired when a patient abandons the checkout and the session expires (after 24 hours by default).

**Action**:
1. Update `consultation_payment.status` to `'failed'`.
2. Release the appointment time slot: update `appointment.status` to `'cancelled'` or delete it.
3. Write audit log.

**Idempotency**: Check `consultation_payment.status` — if already `'failed'` or `'cancelled'`, skip.

---

### `checkout.session.completed` (mode: `subscription`)

Backup handler for the case where `customer.subscription.created` is delayed.

**Action**:
1. Extract `metadata.doctor_id` from the session metadata.
2. If `doctor_subscription` record doesn't exist yet for this doctor: upsert it from session data.
3. Otherwise: verify status is correct and update if needed.
4. Write audit log.

---

### `charge.refund.updated`

Fired when the status of a refund changes (pending → succeeded, or failed).

**Action**:
1. Find `consultation_payment` by `stripe_refund_id`.
2. If refund `status === 'succeeded'`: Confirm `consultation_payment.status = 'refunded'`, set `refunded_at`.
3. If refund `status === 'failed'`: Log the failure; send admin alert for manual review.
4. Write audit log.

---

## Webhook Processing Architecture

```
POST /api/stripe/webhook
  │
  ├─ stripe.webhooks.constructEvent()     ← verify signature
  │    └─ throws on invalid → return 400
  │
  ├─ return 200 immediately               ← acknowledge before processing
  │
  └─ route to handler by event.type:
       ├─ customer.subscription.created      → handleSubscriptionCreated(event)
       ├─ customer.subscription.updated      → handleSubscriptionUpdated(event)
       ├─ customer.subscription.deleted      → handleSubscriptionDeleted(event)
       ├─ customer.subscription.trial_will_end → handleTrialWillEnd(event)
       ├─ invoice.payment_succeeded          → handleInvoicePaymentSucceeded(event)
       ├─ invoice.payment_failed             → handleInvoicePaymentFailed(event)
       ├─ checkout.session.completed         → handleCheckoutCompleted(event)
       ├─ checkout.session.expired           → handleCheckoutExpired(event)
       ├─ charge.refund.updated              → handleRefundUpdated(event)
       └─ * (unhandled)                      → log and return 200 (don't fail)
```

Each handler:
- Runs in a try/catch — exceptions are caught, logged, and do NOT return 500 (to prevent Stripe retries for non-transient failures)
- Checks idempotency before writing
- Writes to `audit_log` after each state change
- Sends email notifications via Resend where appropriate

---

## Environment Variables Required

```env
# Stripe API
STRIPE_SECRET_KEY=sk_live_...          # or sk_test_... for test mode
STRIPE_WEBHOOK_SECRET=whsec_...        # from Stripe Dashboard webhook endpoint
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...

# Plan Price IDs (from Stripe Dashboard)
STRIPE_MONTHLY_PRICE_ID=price_...
STRIPE_ANNUAL_PRICE_ID=price_...
```

These are added to the Azure Key Vault CSI driver manifest alongside existing secrets.
