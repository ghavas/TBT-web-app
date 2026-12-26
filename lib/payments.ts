import "server-only";
import Stripe from "stripe";

let stripe: Stripe | null | undefined;

export function stripeClient(): Stripe | null {
  if (stripe === undefined) {
    const key = process.env.STRIPE_SECRET_KEY;
    stripe = key ? new Stripe(key) : null;
  }
  return stripe;
}

// Demo payments let you click through the whole flow without a Stripe account.
// They are switched off automatically in production.
export function demoPaymentsAllowed() {
  return !stripeClient() && process.env.NODE_ENV !== "production" && process.env.DISABLE_DEMO_PAYMENTS !== "1";
}

export function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
