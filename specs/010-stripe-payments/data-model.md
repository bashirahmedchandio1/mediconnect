# Data Model: Stripe Payment Integration

**Feature**: 010-stripe-payments
**Date**: 2026-04-08

---

## New Tables

### `doctor_subscription`

Tracks a doctor's Stripe subscription to the platform.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | text | PK | UUID generated in app |
| `doctor_id` | text | FK → `user.id`, UNIQUE | One subscription per doctor |
| `stripe_customer_id` | text | NOT NULL, UNIQUE | Stripe Customer ID (`cus_...`) |
| `stripe_subscription_id` | text | NOT NULL, UNIQUE | Stripe Subscription ID (`sub_...`) |
| `stripe_price_id` | text | NOT NULL | Stripe Price ID of the active plan |
| `plan_interval` | text | NOT NULL | `'monthly'` or `'annual'` |
| `status` | text | NOT NULL | `'trialing'` \| `'active'` \| `'past_due'` \| `'cancelled'` \| `'unpaid'` |
| `trial_ends_at` | timestamp | nullable | End of trial period (null if not on trial) |
| `current_period_start` | timestamp | NOT NULL | Start of current billing period |
| `current_period_end` | timestamp | NOT NULL | End of current billing period (next billing date) |
| `cancel_at_period_end` | boolean | NOT NULL, default false | Whether subscription will cancel at period end |
| `cancelled_at` | timestamp | nullable | Timestamp of cancellation |
| `created_at` | timestamp | NOT NULL, default now() | Record creation |
| `updated_at` | timestamp | NOT NULL, default now() | Last state change |

**Indexes**: `doctor_id`, `stripe_subscription_id`, `status`

**State transitions**:
```
(none) → trialing → active → past_due → active (on payment success)
                           ↘ unpaid → cancelled
                  → cancelled (at period end or immediate)
trialing → cancelled (trial ends without payment method)
```

---

### `consultation_payment`

Tracks a single patient payment for one appointment consultation.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | text | PK | UUID generated in app |
| `appointment_id` | text | FK → `appointment.id`, UNIQUE | One payment per appointment |
| `patient_id` | text | FK → `user.id` | The paying patient |
| `stripe_customer_id` | text | NOT NULL | Patient's Stripe Customer ID (`cus_...`) |
| `stripe_checkout_session_id` | text | UNIQUE | Stripe Checkout Session ID (`cs_...`) |
| `stripe_payment_intent_id` | text | UNIQUE, nullable | Payment Intent ID after session completion |
| `amount` | numeric(10,2) | NOT NULL | Charged amount in base currency |
| `currency` | text | NOT NULL, default `'usd'` | ISO 4217 currency code |
| `status` | text | NOT NULL | `'pending'` \| `'succeeded'` \| `'failed'` \| `'refunded'` \| `'partially_refunded'` |
| `refund_amount` | numeric(10,2) | nullable | Amount refunded (null if no refund) |
| `refund_reason` | text | nullable | `'doctor_cancelled'` \| `'patient_cancelled'` \| `'admin_override'` |
| `stripe_refund_id` | text | UNIQUE, nullable | Stripe Refund ID (`re_...`) |
| `refunded_at` | timestamp | nullable | Timestamp when refund was issued |
| `created_at` | timestamp | NOT NULL, default now() | Payment record creation |
| `updated_at` | timestamp | NOT NULL, default now() | Last state change |

**Indexes**: `appointment_id`, `patient_id`, `stripe_payment_intent_id`, `status`

**State transitions**:
```
(none created) → pending (checkout session created, patient redirected)
pending → succeeded (checkout.session.completed webhook)
pending → failed (checkout session expired or payment declined)
succeeded → refunded (full refund issued)
succeeded → partially_refunded (partial refund — out of scope v1, reserved)
```

---

## Existing Table Modifications

### `user` — Add Stripe Customer ID

Add one new nullable column to support patient Stripe Customer lookup:

| Column | Type | Description |
|---|---|---|
| `stripe_customer_id` | text, UNIQUE, nullable | Stripe Customer ID for this user. Set on first consultation payment checkout. Shared across doctor (subscription) and patient (consultation) use cases via the same column. |

*Note*: Doctors also get a Stripe Customer ID at subscription checkout time. Storing it on `user` avoids a separate lookup and handles the case where a user is both a patient and a doctor.

### `doctor_profile` — Add Subscription Gate Field

Add a derived/cached field to avoid joining `doctor_subscription` on every search query:

| Column | Type | Description |
|---|---|---|
| `subscription_status` | text, nullable | Cached subscription status: `'active'` \| `'trialing'` \| `'past_due'` \| `'suspended'` \| null. Updated by webhook handler. Used to gate doctor visibility in patient search results. |

*Rationale*: Joining `doctor_subscription` on every doctor search query would add latency. Caching the status on `doctor_profile` makes the common path (patient searching for a doctor) a single-table query.

### `appointment` — Link to Payment

The appointment table already has `status`. The `consultation_payment.appointment_id` FK is the primary link. No changes needed to the appointment table itself — the payment record is looked up via `consultation_payment.appointment_id`.

---

## Entity Relationships

```
user (doctor)
  └── 1:1 doctor_profile
        └── subscription_status (cached from doctor_subscription)
  └── 0:1 doctor_subscription
        └── stripe_customer_id, stripe_subscription_id, status

user (patient)
  └── stripe_customer_id (on user table)
  └── 1:many appointments
        └── 0:1 consultation_payment
              └── stripe_checkout_session_id, stripe_payment_intent_id, status, refund_*

audit_log
  └── captures every payment state change (payment.succeeded, refund.issued, subscription.activated, etc.)
```

---

## Validation Rules

### doctor_subscription
- `status` must be one of: `trialing`, `active`, `past_due`, `cancelled`, `unpaid`
- `plan_interval` must be one of: `monthly`, `annual`
- `current_period_end` must be after `current_period_start`
- `cancel_at_period_end` can only be true when `status` is `active`
- `stripe_subscription_id` must be unique across all records

### consultation_payment
- `status` must be one of: `pending`, `succeeded`, `failed`, `refunded`
- `amount` must be > 0
- `refund_amount` must be ≤ `amount` when present
- `refund_reason` must be present when `refund_amount` is present
- `stripe_checkout_session_id` is set on creation; `stripe_payment_intent_id` is set after webhook confirmation
- Only one `consultation_payment` record per `appointment_id`

---

## Drizzle Schema Additions

```typescript
// main/src/lib/db/schema.ts additions

export const doctorSubscriptions = pgTable("doctor_subscription", {
  id: text("id").primaryKey(),
  doctorId: text("doctor_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  stripeCustomerId: text("stripe_customer_id").notNull().unique(),
  stripeSubscriptionId: text("stripe_subscription_id").notNull().unique(),
  stripePriceId: text("stripe_price_id").notNull(),
  planInterval: text("plan_interval").notNull(), // "monthly" | "annual"
  status: text("status").notNull(), // "trialing"|"active"|"past_due"|"cancelled"|"unpaid"
  trialEndsAt: timestamp("trial_ends_at"),
  currentPeriodStart: timestamp("current_period_start").notNull(),
  currentPeriodEnd: timestamp("current_period_end").notNull(),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  cancelledAt: timestamp("cancelled_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const consultationPayments = pgTable("consultation_payment", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id")
    .notNull()
    .unique()
    .references(() => appointments.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  stripeCheckoutSessionId: text("stripe_checkout_session_id").unique(),
  stripePaymentIntentId: text("stripe_payment_intent_id").unique(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("usd"),
  status: text("status").notNull().default("pending"),
  // "pending" | "succeeded" | "failed" | "refunded"
  refundAmount: numeric("refund_amount", { precision: 10, scale: 2 }),
  refundReason: text("refund_reason"),
  // "doctor_cancelled" | "patient_cancelled" | "admin_override"
  stripeRefundId: text("stripe_refund_id").unique(),
  refundedAt: timestamp("refunded_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Inferred types
export type DoctorSubscription = typeof doctorSubscriptions.$inferSelect;
export type NewDoctorSubscription = typeof doctorSubscriptions.$inferInsert;
export type ConsultationPayment = typeof consultationPayments.$inferSelect;
export type NewConsultationPayment = typeof consultationPayments.$inferInsert;
```

Existing table modifications (additions only — no columns removed):

```typescript
// In user table, add:
stripeCustomerId: text("stripe_customer_id").unique(),

// In doctorProfiles table, add:
subscriptionStatus: text("subscription_status"),
// "active" | "trialing" | "past_due" | "suspended" | null
```
