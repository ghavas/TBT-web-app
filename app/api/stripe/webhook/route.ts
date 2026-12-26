import type Stripe from "stripe";
import { stripeClient } from "@/lib/payments";
import { finalizeCheckoutSession, markRefundedByPaymentIntent } from "@/lib/checkout";

// Stripe calls this address when a payment finishes or is refunded.
// In the Stripe dashboard, add an endpoint: https://YOUR-DOMAIN/api/stripe/webhook
export async function POST(req: Request) {
  const stripe = stripeClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response("Stripe is not configured", { status: 503 });

  const body = await req.text();
  const sig = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await finalizeCheckoutSession(event.data.object as Stripe.Checkout.Session);
      break;
    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
      if (pi && charge.refunded) await markRefundedByPaymentIntent(pi);
      break;
    }
  }
  return Response.json({ received: true });
}
