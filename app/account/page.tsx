import { liveHref } from "@/lib/livehost";
import Link from "next/link";
import Flash from "@/components/Flash";
import ConsentLink from "@/components/ConsentLink";
import { consentNeeded } from "@/lib/consentdata";
import StatusBadge from "@/components/StatusBadge";
import { isAdmin, requireUser } from "@/lib/auth";
import { bowlersFor, entriesForUser, statsForBowlers, tournamentLinesForBowlers } from "@/lib/data";
import { bowlsIn, bowlsInCutoffYear, dateLabel, genderLabel, money } from "@/lib/format";
import { updateProfile } from "../actions/bowlers";
import { entryPots } from "@/lib/doubles";
import { METHOD_LABELS } from "@/lib/manualpay";

export const metadata = { title: "Bowler Account" };
export const dynamic = "force-dynamic";

export default async function Account({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser("/account");
  const [bowlers, entries] = await Promise.all([bowlersFor(user.id), entriesForUser(user.id)]);
  const cutoff = bowlsInCutoffYear();
  const ids = bowlers.map((b) => b.id);
  const [stats, lines] = await Promise.all([statsForBowlers(ids), tournamentLinesForBowlers(ids)]);
  const anyStats = bowlers.some((b) => stats.get(b.id));

  return (
    <>
      <h1>Bowler Account</h1>
      <p className="meta" style={{ marginTop: "-.5rem" }}>Signed in as {user.first_name} {user.last_name}</p>
      <Flash searchParams={searchParams} />
      {isAdmin(user) && (
        <div className="admin-callout">
          <div><strong>You&apos;re the tournament director.</strong> This page is your Bowler Account, the same one parents see.</div>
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
                <tr><th>Name</th><th>Bowls in</th><th>Age Aug 1, {cutoff}</th><th>Entering average</th><th>USBC ID</th><th>Tournament average</th><th className="num">Games bowled</th><th className="num">Tournaments</th><th>Last tournament</th><th></th></tr>
              </thead>
              <tbody>
                {bowlers.map((b) => (
                  <tr key={b.id}>
                    <td>
                      {b.first_name} {b.last_name}
                      {b.is_family === 0 && <div><span className="badge pending">Not registered</span></div>}
                    </td>
                    <td>{bowlsIn(b.date_of_birth, cutoff, b.is_senior).label}<div className="meta">{genderLabel(b)}</div></td>
                    <td>{bowlsIn(b.date_of_birth, cutoff).age ?? "-"}</td>
                    <td>{b.average ?? "-"}</td>
                    <td>{b.usbc_id ?? "-"}</td>
                    <td><strong>{stats.get(b.id)?.average ?? "-"}</strong></td>
                    <td className="num">{stats.get(b.id)?.games ?? 0}</td>
                    <td className="num">{stats.get(b.id)?.tournaments ?? 0}</td>
                    <td>{stats.get(b.id)?.last_date ? dateLabel(stats.get(b.id)!.last_date!) : "-"}</td>
                    <td><Link href={`/account/bowlers/${b.id}`}>Edit</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {bowlers.some((b) => bowlsIn(b.date_of_birth, cutoff, b.is_senior).senior) && <p className="hint">* Senior, over 50</p>}
            {bowlers.some((b) => (!b.usbc_id && bowlsIn(b.date_of_birth, cutoff).label === "Youth") || b.average === null) && (
              <p className="hint">Each bowler needs an entering average and USBC ID. Tap Edit to add any that are missing.</p>
            )}
          </div>
        )}
      </div>

      {bowlers.length > 0 && (
        <div className="card">
          <h2>Tournament stats</h2>
          <p className="hint">Averages across every game bowled at True Bowling Tournaments events, updated as final scores are entered.</p>
          {!anyStats ? (
            <p className="meta">Stats show here after a bowler's first tournament scores are in.</p>
          ) : (
            bowlers.map((b) => {
              const s = stats.get(b.id);
              if (!s) return null;
              const mine = lines.filter((l) => l.bowler_id === b.id);
              return (
                <div key={b.id} style={{ marginBottom: "1rem" }}>
                  <h3>{b.first_name} {b.last_name}</h3>
                  <p className="meta" style={{ marginTop: "-.4rem" }}>High game {s.high_game}</p>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Tournament</th><th className="num">Games</th><th className="num">Average</th><th className="num">High</th></tr></thead>
                      <tbody>
                        {mine.map((l) => (
                          <tr key={l.slug}>
                            <td><Link href={liveHref(l)}>{l.name}</Link><div className="meta">{dateLabel(l.start_date)}</div></td>
                            <td className="num">{l.games}</td>
                            <td className="num">{Math.round((l.pins / l.games) * 10) / 10}</td>
                            <td className="num">{l.high_game}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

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
                    <td>{e.bowler_first} {e.bowler_last}{e.partner_last && <div className="meta">Teamed with {e.partner_first} {e.partner_last}</div>}{entryPots(e.side_pots).length > 0 && <div className="meta">Side pots: {entryPots(e.side_pots).map((p) => p.name).join(", ")}</div>}</td>
                    <td>{e.division}</td>
                    <td>
                      <StatusBadge status={e.status} />
                      {consentNeeded(e) && <div style={{ marginTop: ".35rem" }}><ConsentLink id={e.id} signedAt={e.consent_signed_at} /></div>}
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
          <input id="pp" name="phone" type="tel" autoComplete="tel" defaultValue={user.phone ?? ""} required />
          <div className="form-actions"><button className="btn" type="submit">Save</button></div>
        </form>
      </details>
    </>
  );
}
