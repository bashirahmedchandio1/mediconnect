import { stripe } from "@/lib/stripe";
import {
  handleSubscriptionCreated,
  handleSubscriptionUpdated,
  handleSubscriptionDeleted,
  handleTrialWillEnd,
  handleInvoicePaymentSucceeded,
  handleInvoicePaymentFailed,
  handleCheckoutCompleted,
  handleCheckoutExpired,
  handleRefundUpdated,
} from "@/lib/stripe-webhooks";

// Disable body parsing — Stripe requires the raw request body for signature verification
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return Response.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET not configured");
    return Response.json({ error: "Webhook not configured" }, { status: 500 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Acknowledge immediately — process asynchronously to avoid Stripe timeout
  // (All handlers catch their own errors — they will not throw to this level)
  void processWebhookEvent(event);

  return Response.json({ received: true });
}

async function processWebhookEvent(event: ReturnType<typeof stripe.webhooks.constructEvent>) {
  try {
    switch (event.type) {
      case "customer.subscription.created":
        await handleSubscriptionCreated(event);
        break;
      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event);
        break;
      case "customer.subscription.trial_will_end":
        await handleTrialWillEnd(event);
        break;
      case "invoice.payment_succeeded":
        await handleInvoicePaymentSucceeded(event);
        break;
      case "invoice.payment_failed":
        await handleInvoicePaymentFailed(event);
        break;
      case "checkout.session.completed":
        await handleCheckoutCompleted(event);
        break;
      case "checkout.session.expired":
        await handleCheckoutExpired(event);
        break;
      case "charge.refund.updated":
        await handleRefundUpdated(event);
        break;
      default:
        // Unhandled event types are logged but not failed
        console.log(`Unhandled Stripe event type: ${event.type}`);
    }
  } catch (err) {
    // Log but never re-throw — prevents Stripe from getting a 500 and retrying
    console.error(`Error processing Stripe event ${event.type}:`, err);
  }
}
