# Implementation Plan: Stripe Payment Integration

**Branch**: `010-stripe-payments` | **Date**: 2026-04-08 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/010-stripe-payments/spec.md`

---

## Summary

Integrate Stripe as the payment processor for two distinct revenue flows:

1. **Doctor Platform Subscriptions** — Doctors pay a Monthly or Annual SaaS fee to be active on the platform. Stripe Billing handles the subscription lifecycle (trial, renewal, dunning, cancellation). Dashboard access and appointment availability are gated on an active subscription status.

2. **Patient Consultation Payments** — Patients pay a per-consultation fee (set by the doctor) when booking an appointment. Payment is collected via Stripe Checkout. Appointments are only confirmed on successful payment capture. Automated refund logic handles cancellation scenarios.

Stripe webhooks are the source of truth for all payment state transitions. A dedicated webhook handler processes events idempotently and drives all downstream state changes (subscription status, appointment confirmation, account suspension, refund completion).

---

## Technical Context

**Language/Version**: TypeScript 5 / Next.js 16 (App Router)
**Primary Dependencies**: `stripe` SDK (latest), existing stack — better-auth, Drizzle ORM, NeonDB (Postgres), Resend (email), Zod (validation)
**Storage**: NeonDB (Postgres via Drizzle ORM) — 2 new tables: `doctor_subscription`, `consultation_payment`
**Testing**: Manual testing with Stripe test mode cards + Stripe CLI webhook forwarding
**Target Platform**: Web service (Next.js App Router on AKS)
**Project Type**: Feature extension on existing web service
**Performance Goals**: Webhook processing < 5s; checkout redirect < 2s
**Constraints**: PCI DSS compliance via Stripe-hosted Checkout (no raw card data on platform servers); HIPAA audit logging for all payment events
**Scale/Scope**: ~100–500 active doctor subscriptions; ~1,000–10,000 consultation payments/month initially

---

## Constitution Check

*Constitution template is not yet filled out for this project — no active gates to evaluate. Proceeding.*

---

## Project Structure

### Documentation (this feature)

```text
specs/010-stripe-payments/
├── spec.md              ✅ (speckit.specify output)
├── plan.md              ✅ This file (speckit.plan output)
├── research.md          ✅ (speckit.plan Phase 0)
├── data-model.md        ✅ (speckit.plan Phase 1)
├── quickstart.md        ✅ (speckit.plan Phase 1)
├── contracts/           ✅ (speckit.plan Phase 1)
│   ├── api-endpoints.md
│   └── webhook-events.md
├── checklists/
│   └── requirements.md  ✅
└── tasks.md             (speckit.tasks output)
```

### Source Code (repository root)

```text
main/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── stripe/
│   │   │   │   ├── checkout/route.ts        # Create Checkout Sessions (subscription + payment)
│   │   │   │   ├── portal/route.ts          # Create Customer Portal sessions
│   │   │   │   └── webhook/route.ts         # Stripe webhook handler (raw body)
│   │   │   └── payments/
│   │   │       └── consultation/[appointmentId]/
│   │   │           ├── route.ts             # Initiate consultation payment checkout
│   │   │           └── refund/route.ts      # Trigger manual/automatic refund
│   │   └── dashboard/
│   │       └── doctor/
│   │           └── billing/
│   │               ├── page.tsx             # Doctor billing page
│   │               └── success/page.tsx     # Post-checkout success landing
│   ├── components/
│   │   └── dashboard/
│   │       ├── doctor/
│   │       │   └── billing/
│   │       │       ├── BillingPage.tsx           # Main billing page component
│   │       │       ├── PlanSelector.tsx          # Plan cards (Monthly/Annual)
│   │       │       ├── SubscriptionStatus.tsx    # Current plan + status display
│   │       │       ├── BillingHistory.tsx        # Invoice list
│   │       │       └── SubscribeButton.tsx       # CTA → Stripe Checkout redirect
│   │       ├── patient/
│   │       │   └── booking/
│   │       │       ├── PaymentSummary.tsx         # Fee display before checkout
│   │       │       └── PaymentStatus.tsx          # Post-payment confirmation
│   │       └── admin/
│   │           └── analytics/
│   │               └── PaymentMetrics.tsx         # MRR, revenue, failed payments
│   └── lib/
│       ├── stripe.ts                  # Stripe SDK client + plan helpers
│       ├── stripe-webhooks.ts         # Webhook event handlers (one fn per event type)
│       ├── db/
│       │   └── schema.ts              # Extended with doctor_subscription + consultation_payment
│       └── validations/
│           └── stripe.ts              # Zod schemas for Stripe API request bodies
```

**Structure Decision**: Single Next.js project under `main/` — the existing project structure. New code follows the established pattern: API routes under `src/app/api/`, components under `src/components/dashboard/`, shared utilities under `src/lib/`.

---

## Complexity Tracking

No constitution violations identified.

