# API Contracts: Stripe Payment Integration

**Feature**: 010-stripe-payments
**Date**: 2026-04-08

All endpoints require authentication via better-auth session cookie. Role guards use the existing `requireDoctor()`, `requirePatient()`, `requireAuth()` helpers from `src/lib/auth-guards.ts`.

---

## Stripe Checkout & Portal

### POST `/api/stripe/checkout`

Creates a Stripe Checkout Session for either a subscription or a one-time consultation payment.

**Auth**: Authenticated user (doctor for subscription, patient for consultation)

**Request Body**:
```typescript
// For doctor subscription:
{
  type: "subscription";
  priceId: string;          // STRIPE_MONTHLY_PRICE_ID or STRIPE_ANNUAL_PRICE_ID
}

// For patient consultation:
{
  type: "consultation";
  appointmentId: string;    // The appointment being paid for
}
```

**Response — 200**:
```typescript
{
  url: string;    // Stripe-hosted Checkout URL to redirect the user to
}
```

**Response — 400**: Invalid request body (Zod validation failure)
**Response — 403**: Wrong role (e.g., patient trying to create subscription)
**Response — 409**: Consultation payment already exists for this appointment
**Response — 500**: Stripe API error

**Behavior notes**:
- For subscriptions: Creates/reuses a Stripe Customer for the doctor. Sets `trial_period_days: 14` for first-time subscribers. Sets `success_url` to `/dashboard/doctor/billing/success` and `cancel_url` to `/dashboard/doctor/billing`.
- For consultations: Creates/reuses a Stripe Customer for the patient. Creates a `consultation_payment` record with `status: 'pending'`. Uses `metadata.appointment_id` for webhook correlation. Sets `success_url` to `/dashboard/patient/appointments?payment=success` and `cancel_url` back to the booking page.

---

### POST `/api/stripe/portal`

Creates a Stripe Customer Portal session for subscription self-management.

**Auth**: Doctor only (requireDoctor)

**Request Body**: None

**Response — 200**:
```typescript
{
  url: string;    // Stripe Customer Portal URL to redirect the doctor to
}
```

**Response — 404**: Doctor has no active subscription (no Stripe Customer ID on record)
**Response — 500**: Stripe API error

**Behavior notes**:
- Sets `return_url` to `/dashboard/doctor/billing`.
- The portal allows: view invoices, update payment method, switch between Monthly and Annual plans, cancel subscription.

---

### POST `/api/stripe/webhook`

Receives and processes Stripe webhook events. This endpoint uses the raw request body for signature verification.

**Auth**: None (Stripe webhook signature verification only)

**Headers required**: `stripe-signature`

**Request Body**: Raw Stripe event JSON

**Response — 200**: Event acknowledged
**Response — 400**: Invalid signature or malformed event

**Processed events**: See `contracts/webhook-events.md`

---

## Consultation Payment Endpoints

### POST `/api/payments/consultation/[appointmentId]`

Initiates the consultation payment flow for a specific appointment.

**Auth**: Patient only (must be the patient on the appointment)

**URL Params**: `appointmentId` — the appointment to pay for

**Response — 200**:
```typescript
{
  checkoutUrl: string;   // Stripe Checkout URL
  paymentId: string;     // consultation_payment.id (for frontend tracking)
}
```

**Response — 400**: Appointment already paid or not in payable state
**Response — 403**: Caller is not the patient on this appointment
**Response — 404**: Appointment not found
**Response — 409**: Doctor's subscription is not active (appointment cannot be accepted)

---

### POST `/api/payments/consultation/[appointmentId]/refund`

Triggers a refund for a paid consultation. Called server-side during appointment cancellation — not a public user-facing endpoint.

**Auth**: Internal server-side call only (or admin override)

**Request Body**:
```typescript
{
  reason: "doctor_cancelled" | "patient_cancelled" | "admin_override";
}
```

**Response — 200**:
```typescript
{
  refundId: string;          // Stripe Refund ID
  refundAmount: number;      // Amount refunded in cents
  status: "succeeded" | "pending";
}
```

**Response — 400**: Payment not in refundable state (already refunded, or failed)
**Response — 404**: No payment record found for this appointment
**Response — 422**: Cancellation is within 24-hour no-refund window (patient-initiated only)

---

## Modified Existing Endpoints

### GET `/api/doctors` (extended)

The existing public doctor search endpoint is modified to filter out doctors without `subscription_status IN ('active', 'trialing')`.

No request/response contract changes — the filtering is transparent to the caller.

---

### POST `/api/appointments` (extended)

The existing appointment creation endpoint is extended to:
1. Verify the target doctor has an active subscription before creating the appointment.
2. Return `{ requiresPayment: true, amount: number, currency: string }` instead of immediately confirming the appointment.
3. The appointment is created with `status: 'pending_payment'` until the payment webhook confirms it.

**Response — 200 (modified)**:
```typescript
{
  appointmentId: string;
  status: "pending_payment";    // was "confirmed" before payment integration
  requiresPayment: true;
  amount: number;               // in base currency units (e.g., 7500 for $75.00)
  currency: string;
  checkoutUrl: string;          // Stripe Checkout URL to redirect patient
}
```

---

## Doctor Billing Page Data

### GET `/api/doctor/billing`

Returns the current subscription status and plan details for the authenticated doctor's billing page.

**Auth**: Doctor only (requireDoctor)

**Response — 200**:
```typescript
{
  subscription: {
    status: "trialing" | "active" | "past_due" | "cancelled" | "unpaid" | null;
    planInterval: "monthly" | "annual" | null;
    currentPeriodEnd: string | null;    // ISO 8601
    cancelAtPeriodEnd: boolean;
    trialEndsAt: string | null;         // ISO 8601
  };
  plans: {
    monthly: { priceId: string; amount: number; currency: string; interval: "month" };
    annual: { priceId: string; amount: number; currency: string; interval: "year"; savingsPercent: number };
  };
}
```

**Response — 200 (no subscription)**:
```typescript
{
  subscription: null;
  plans: { /* same as above */ };
}
```

---

## Admin Payment Analytics

### GET `/api/admin/analytics/payments`

Returns payment and subscription metrics for the admin analytics dashboard.

**Auth**: Admin only (requireAdmin)

**Query Params**:
- `from` (ISO date, optional) — start of date range
- `to` (ISO date, optional) — end of date range

**Response — 200**:
```typescript
{
  subscriptions: {
    activeCount: number;
    trialingCount: number;
    pastDueCount: number;
    cancelledThisPeriod: number;
    mrr: number;               // Monthly Recurring Revenue in base currency
  };
  consultations: {
    totalRevenue: number;      // Gross consultation revenue in period
    totalCount: number;
    refundedCount: number;
    refundedAmount: number;
    failedCount: number;
  };
  failedPayments: Array<{
    doctorId: string;
    doctorName: string;
    amount: number;
    failedAt: string;
    subscriptionStatus: string;
  }>;
  subscriptionTable: Array<{
    doctorId: string;
    doctorName: string;
    planInterval: string;
    status: string;
    currentPeriodEnd: string;
  }>;
}
```
