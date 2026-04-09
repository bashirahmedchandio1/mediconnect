import { requireDoctor } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { stripe } from "@/lib/stripe";
import { eq } from "drizzle-orm";

export async function POST() {
  const session = await requireDoctor();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [doctorUser] = await db
    .select({ stripeCustomerId: user.stripeCustomerId })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);

  if (!doctorUser?.stripeCustomerId) {
    return Response.json({ error: "No billing account found. Please subscribe first." }, { status: 404 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

  try {
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: doctorUser.stripeCustomerId,
      return_url: `${appUrl}/dashboard/doctor/billing`,
    });

    return Response.json({ url: portalSession.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to open billing portal";
    return Response.json({ error: message }, { status: 500 });
  }
}
