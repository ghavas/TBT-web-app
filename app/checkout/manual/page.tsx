import TestBanner from "@/components/TestBanner";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { entriesById } from "@/lib/data";
import { dateLabel, money } from "@/lib/format";
import { fillStep, manualHoldDays, manualMethod, METHOD_LABELS } from "@/lib/manualpay";
import ConsentLink from "@/components/ConsentLink";
import { consentNeeded } from "@/lib/consentdata";
import { entryPots } from "@/lib/doubles";
import StatusBadge from "@/components/StatusBadge";

export const metadata = { title: "How to pay" };
export const dynamic = "force-dynamic";

export default async function ManualPay({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const code = (sp.code ?? "").toUpperCase();
  const ids = await all<{ id: number }>("SELECT id FROM entries WHERE payment_ref = ? AND user_id = ?", [code, user.id]);
  const rows = await entriesById(ids.map((r) => r.id));
  if (!rows.length) notFound();
  const method = manualMethod(rows[0].payment_method ?? "");
  const due = rows.filter((e) => e.status === "pending");
  const amount = money(due.reduce((s, e) => s + e.amount_cents, 0));
  const label = METHOD_LABELS[rows[0].payment_method ?? ""] ?? "the app";

  return (
    <div className="narrow">
      <TestBanner on={rows[0].is_test} pay />
      <h1>{due.length ? `Pay with ${label}` : "You're all paid"}</h1>
      {due.length > 0 && method ? (
        <>
          <p className="meta">
            {rows[0].is_doubles ? "Your team is on the list. This covers the team fee and any side pots." : "Your bowlers are on the list."} Send the payment within {manualHoldDays()} days to keep their spots.
            {process.env.RESEND_API_KEY ? " We emailed you these steps too." : ""}
          </p>
          <div className="card">
            <div className="spread">
              <div>
                <div className="meta">Send exactly</div>
                <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "var(--gold)" }}>{amount}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="meta">To</div>
                <div style={{ fontWeight: 700 }}>{method.sendTo}</div>
                {method.recipientName && <div className="meta">{method.recipientName}</div>}
              </div>
            </div>
            <div className="alert info" style={{ marginTop: "1rem" }}>
              Put this code in the note: <strong style={{ fontSize: "1.15rem", letterSpacing: ".05em" }}>{code}</strong>
            </div>
            <ol>
              {method.steps.map((st, i) => (
                <li key={i}>{fillStep(st, { to: method.sendTo, amount, code, name: method.recipientName })}</li>
              ))}
            </ol>
            {method.link && (
              <a className="btn gold block" href={method.link} target="_blank" rel="noreferrer">Open {method.label}</a>
            )}
          </div>
        </>
      ) : due.length > 0 ? (
        <div className="alert info">This payment option was turned off. Please contact the tournament director, and mention code {code}.</div>
      ) : null}
      {rows.some((e) => consentNeeded(e) && !e.consent_signed_at) && (
        <div className="alert info">
          <strong>One more step for youth bowlers:</strong> USBC&apos;s Consent Form has to be signed before they bowl. The bowler signs it, and so does a parent or guardian if the bowler is under 18.
          {rows.filter((e) => consentNeeded(e) && !e.consent_signed_at).map((e) => (
            <div key={e.id} className="row" style={{ marginTop: ".6rem" }}><span>{e.bowler_first} {e.bowler_last}</span> <ConsentLink id={e.id} signedAt={null} /></div>
          ))}
        </div>
      )}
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
      <Link className="btn ghost" href="/account">Go to my account</Link>
    </div>
  );
}
