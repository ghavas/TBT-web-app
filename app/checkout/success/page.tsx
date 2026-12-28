import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { entriesById, type EntryRow } from "@/lib/data";
import { dateLabel, money } from "@/lib/format";
import { stripeClient } from "@/lib/payments";
import { finalizeCheckoutSession } from "@/lib/checkout";
import { entryPots } from "@/lib/doubles";
import StatusBadge from "@/components/StatusBadge";

export const metadata = { title: "You're registered" };
export const dynamic = "force-dynamic";

export default async function Success({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  let rows: EntryRow[] = [];
  if (sp.session_id && stripeClient()) {
    const session = await stripeClient()!.checkout.sessions.retrieve(sp.session_id);
    await finalizeCheckoutSession(session); // the webhook does this too; this covers a slow webhook
    const ids = await all<{ id: number }>("SELECT id FROM entries WHERE stripe_session_id = ?", [sp.session_id]);
    rows = await entriesById(ids.map((r) => r.id));
  } else if (sp.demo) {
    rows = await entriesById(sp.demo.split(",").map(Number).filter(Boolean));
  }
  rows = rows.filter((r) => r.user_id === user.id);
  const allPaid = rows.length > 0 && rows.every((r) => r.status === "paid");

  return (
    <div className="narrow">
      <h1>{allPaid ? "You're registered!" : "Payment received"}</h1>
      <p className="meta">
        {allPaid
          ? "A receipt is on its way to your email. See you on the lanes."
          : "We're confirming your payment. This page and your account will update in a moment."}
      </p>
      <div className="card">
        <table>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td>
                  <strong>{e.bowler_first} {e.bowler_last}</strong>
                  <div className="meta">{e.tournament_name} · {dateLabel(e.start_date)} · {e.division}</div>
                  {e.partner_last && <div className="meta">Teamed with {e.partner_first} {e.partner_last}</div>}{entryPots(e.side_pots).length > 0 && <div className="meta">Side pots: {entryPots(e.side_pots).map((p) => p.name).join(", ")}</div>}
                </td>
                <td><StatusBadge status={e.status} /></td>
                <td className="num">{money(e.amount_cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Link className="btn" href="/account">Go to my account</Link>
    </div>
  );
}
