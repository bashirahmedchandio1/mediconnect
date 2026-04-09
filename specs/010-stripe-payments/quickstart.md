# Quickstart: Testing Stripe Payment Integration

**Feature**: 010-stripe-payments
**Date**: 2026-04-08

---

## Prerequisites

1. Stripe account with test mode enabled
2. Stripe CLI installed (`brew install stripe/stripe-cli/stripe` or equivalent)
3. Two Stripe Products created in test mode:
   - **MediConnect Monthly** — $99/month recurring price
   - **MediConnect Annual** — $990/year recurring price (≈16% savings)
4. A free trial configuration: both prices should have `trial_period_days: 14` set in the Checkout Session (not on the Price itself, so the trial applies to first subscription only)

---

## Environment Setup

Add to `.env.local`:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...      # will be set after step below
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_MONTHLY_PRICE_ID=price_...    # from Stripe Dashboard
STRIPE_ANNUAL_PRICE_ID=price_...     # from Stripe Dashboard
```

## Local Webhook Forwarding

```bash
# Start Stripe CLI webhook forwarding
stripe listen --forward-to localhost:3000/api/stripe/webhook

# Copy the webhook signing secret printed by the CLI and set STRIPE_WEBHOOK_SECRET in .env.local
```

---

## Test Scenario 1: Doctor Subscribes (P1)

1. Log in as a verified doctor with no active subscription.
2. Navigate to `/dashboard/doctor/billing`.
3. Verify the subscription prompt and both plan options are shown.
4. Click "Subscribe — Monthly Plan".
5. On the Stripe-hosted checkout page, use test card `4242 4242 4242 4242`, any future expiry, any CVC.
6. Click "Subscribe".
7. Verify redirect to `/dashboard/doctor/billing/success`.
8. Navigate to `/dashboard/patient` (as a patient) and search for the doctor — they should now appear.
9. In the Stripe CLI terminal, verify `checkout.session.completed` and `customer.subscription.created` events appear.
10. Check the `doctor_subscription` table in Drizzle Studio — a new record with `status: 'trialing'` should exist.

**Expected**: Doctor is now active and bookable. ✅

---

## Test Scenario 2: Payment Failure + Grace Period (P2)

1. Log in as a subscribed doctor.
2. Trigger a payment failure using the Stripe CLI:
   ```bash
   stripe trigger invoice.payment_failed
   ```
3. Verify the doctor receives a payment failure email (check Resend logs or Resend dashboard).
4. Verify `doctor_subscription.status` changes to `'past_due'`.
5. Verify the doctor still appears in search results (still in grace period).
6. Trigger subscription cancellation (unpaid):
   ```bash
   stripe trigger customer.subscription.deleted
   ```
7. Verify `doctor_subscription.status` changes to `'cancelled'`.
8. Verify the doctor no longer appears in patient search results.

**Expected**: Grace period works, suspension is automatic after expiry. ✅

---

## Test Scenario 3: Patient Books and Pays (P3)

1. Log in as a patient.
2. Find an active subscribed doctor and select an available time slot.
3. Verify the booking confirmation page shows the doctor's consultation fee.
4. Click "Proceed to Payment".
5. On Stripe Checkout, use test card `4242 4242 4242 4242`.
6. Confirm payment.
7. Verify redirect to the patient appointments page with a success message.
8. Verify the appointment status is `'confirmed'` in the database.
9. Verify the patient receives a confirmation email with a receipt.
10. Verify the doctor receives an appointment notification.

**Expected**: Appointment confirmed only after payment. ✅

---

## Test Scenario 4: Patient Payment Failure (P3 edge case)

1. Log in as a patient and start the booking flow for a paid consultation.
2. On Stripe Checkout, use the failing test card `4000 0000 0000 9995` (card declined).
3. Verify the checkout shows a payment decline error.
4. Return to the platform via the cancel URL.
5. Verify NO appointment record exists (or appointment is in `'pending_payment'` and then `'cancelled'` after session expires).
6. Verify the time slot is still available for booking.

**Expected**: No appointment created on payment failure. ✅

---

## Test Scenario 5: Doctor Cancels → Auto Refund (P4)

1. Use Test Scenario 3 to create a confirmed paid appointment.
2. Log in as the doctor and cancel the appointment.
3. Verify the `consultation_payment.refund_reason` is `'doctor_cancelled'`.
4. Verify `consultation_payment.status` is `'refunded'`.
5. Verify the patient receives a refund confirmation email.
6. In the Stripe Dashboard (test mode), verify the refund appears on the payment.

**Expected**: Full refund issued automatically. ✅

---

## Test Scenario 6: Patient Cancels (within/outside 24h) (P4)

**Outside 24 hours**:
1. Create a confirmed paid appointment scheduled > 24 hours from now.
2. Log in as the patient and cancel it.
3. Verify a full refund is issued and the patient is notified.

**Within 24 hours**:
1. Create a confirmed paid appointment scheduled < 24 hours from now.
2. Log in as the patient and cancel it.
3. Verify NO refund is issued.
4. Verify the patient sees "Appointment cancelled — No refund applied (within 24-hour window)".

**Expected**: Refund policy enforced correctly. ✅

---

## Test Scenario 7: Admin Revenue Dashboard (P5)

1. Log in as admin.
2. Navigate to `/dashboard/admin/analytics`.
3. Verify the payment section shows:
   - Active subscription count (matches test subscriptions created above)
   - MRR (monthly plan price × active monthly count + annual plan price/12 × active annual count)
   - Consultation revenue (sum of confirmed payments)
4. Apply a date range filter and verify metrics update.

**Expected**: Admin sees accurate payment metrics. ✅

---

## Test Cards Reference

| Card Number | Behavior |
|---|---|
| `4242 4242 4242 4242` | Succeeds immediately |
| `4000 0000 0000 9995` | Card declined |
| `4000 0025 0000 3155` | Requires 3D Secure authentication |
| `4000 0000 0000 0002` | Card declined with insufficient funds |

Use any future expiry date (e.g., `12/29`) and any 3-digit CVC.
