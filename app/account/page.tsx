import Link from "next/link";
import Flash from "@/components/Flash";
import StatusBadge from "@/components/StatusBadge";
import { isAdmin, requireUser } from "@/lib/auth";
import { bowlersFor, entriesForUser } from "@/lib/data";
import { ageOnAugustFirst, dateLabel, money, seasonStartYearFor } from "@/lib/format";
import { updateProfile } from "../actions/bowlers";
import { METHOD_LABELS } from "@/lib/manualpay";

export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";

export default async function Account({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser("/account");
  const [bowlers, entries] = await Promise.all([bowlersFor(user.id), entriesForUser(user.id)]);
  const season = seasonStartYearFor(new Date().toISOString().slice(0, 10));

  return (
    <>
      <h1>Hi, {user.first_name}</h1>
      <Flash searchParams={searchParams} />
      {isAdmin(user) && (
        <div className="admin-callout">
          <div><strong>You&apos;re the tournament director.</strong> This page is your family account, the same one parents see.</div>
          <div className="row">
            <Link className="btn small" href="/admin">Admin dashboard</Link>
            <Link className="btn small" href="/scorekeeper">Enter scores</Link>
          </div>
        </div>
      )}

      <div className="card">
        <div className="spread">
          <h2>My bowlers</h2>
          <Link className="btn small" href="/account/bowlers/new">Add a bowler</Link>
        </div>
        {bowlers.length === 0 ? (
          <p className="meta">Add each bowler you'll register. You only do this once.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Bowls in</th><th>Age Aug 1, {season}</th><th>Average</th><th></th></tr>
              </thead>
              <tbody>
                {bowlers.map((b) => (
                  <tr key={b.id}>
                    <td>{b.first_name} {b.last_name}</td>
                    <td>{b.category}</td>
                    <td>{ageOnAugustFirst(b.date_of_birth, season)}</td>
                    <td>{b.average ?? "-"}</td>
                    <td><Link href={`/account/bowlers/${b.id}`}>Edit</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2>My entries</h2>
        {entries.length === 0 ? (
          <p className="meta">No entries yet. <Link href="/">Find a tournament</Link>.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Tournament</th><th>Bowler</th><th>Division</th><th>Status</th><th className="num">Amount</th><th></th></tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <Link href={`/tournaments/${e.tournament_slug}`}>{e.tournament_name}</Link>
                      <div className="meta">{dateLabel(e.start_date)}</div>
                    </td>
                    <td>{e.bowler_first} {e.bowler_last}</td>
                    <td>{e.division}</td>
                    <td>
                      <StatusBadge status={e.status} />
                      {e.status === "pending" && e.payment_ref && <div className="meta">{METHOD_LABELS[e.payment_method ?? ""]} · code {e.payment_ref}</div>}
                    </td>
                    <td className="num">{money(e.amount_cents)}</td>
                    <td>
                      {e.status === "pending" && e.payment_ref ? (
                        <Link className="btn small gold" href={`/checkout/manual?code=${e.payment_ref}`}>How to pay</Link>
                      ) : e.status === "pending" ? (
                        <Link className="btn small gold" href={`/register/${e.tournament_slug}`}>Pay now</Link>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <details className="card">
        <summary><strong>My contact details</strong></summary>
        <form action={updateProfile}>
          <div className="grid two">
            <div><label htmlFor="pf">First name</label><input id="pf" name="first_name" defaultValue={user.first_name} required /></div>
            <div><label htmlFor="pl">Last name</label><input id="pl" name="last_name" defaultValue={user.last_name} required /></div>
          </div>
          <label htmlFor="pe">Email</label>
          <input id="pe" value={user.email} disabled />
          <label htmlFor="pp">Mobile phone</label>
          <input id="pp" name="phone" defaultValue={user.phone ?? ""} />
          <div className="form-actions"><button className="btn" type="submit">Save</button></div>
        </form>
      </details>
    </>
  );
}
