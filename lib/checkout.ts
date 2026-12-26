import "server-only";
import type Stripe from "stripe";
import { all, run } from "./db";
import { markEntriesPaid } from "./data";

// Marks the entries in a paid Stripe Checkout session as paid. Safe to call more than once.
export async function finalizeCheckoutSession(session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid") return 0;
  const rows = await all<{ id: number }>("SELECT id FROM entries WHERE stripe_session_id = ?", [session.id]);
  const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
  await markEntriesPaid(rows.map((r) => r.id), "card", { sessionId: session.id, paymentIntent: pi });
  return rows.length;
}

export async function markRefundedByPaymentIntent(paymentIntent: string) {
  await run("UPDATE entries SET status = 'refunded' WHERE stripe_payment_intent = ? AND status = 'paid'", [paymentIntent]);
}
