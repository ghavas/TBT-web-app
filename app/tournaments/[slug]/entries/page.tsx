import TestBanner from "@/components/TestBanner";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { tournamentBySlug } from "@/lib/data";
import { byTeam } from "@/lib/doubles";
import { bowlsIn, dateRange, divisionsOf, publicName, seasonStartYearFor } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entry list", robots: { index: false } };

type Row = { first_name: string; last_name: string; division: string; status: string; squad: string | null; team_ref: string | null; date_of_birth: string };
type Shown = { names: string; division: string; status: string; squad: string | null };

// Public list of who is registered and whether each entry is paid. Signed-in visitors see full
// names; everyone else sees first name and last initial, the same as the live scores page, since many
// bowlers are minors. The registration page tells parents so.
export default async function EntryList({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = await tournamentBySlug(slug);
  if (!t || t.status === "draft") notFound();
  const bowlers = await all<Row>(
    `SELECT b.first_name, b.last_name, b.date_of_birth, e.team_ref, e.division, e.status, e.squad
     FROM entries e JOIN bowlers b ON b.id = e.bowler_id
     WHERE e.tournament_id = ? AND e.status IN ('paid', 'pending')
     ORDER BY e.division, b.last_name, b.first_name`,
    [t.id],
  );
  const signedIn = !!(await currentUser());
  const nameOf = (r: Row) => (signedIn ? `${r.first_name} ${r.last_name}` : publicName(r.first_name, r.last_name));
  // Doubles: one row per team, adult first.
  const doubles = !!t.is_doubles;
  const season = seasonStartYearFor(t.start_date);
  const listed = doubles
    ? byTeam(bowlers.map((r) => ({ ...r, bowler_first: r.first_name, bowler_last: r.last_name })), (r) => bowlsIn(r.date_of_birth, season).label === "Youth")
    : bowlers;
  const teams = new Map<string, Shown>();
  listed.forEach((r, i) => {
    const key = (doubles && r.team_ref) || `#${i}`;
    const seen = teams.get(key);
    if (seen) seen.names += ` & ${nameOf(r)}`;
    else teams.set(key, { names: nameOf(r), division: r.division, status: r.status, squad: r.squad });
  });
  const rows = [...teams.values()];
  const order = divisionsOf(t);
  const groups = [...new Set(rows.map((r) => r.division))].sort(
    (a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999),
  );
  const paid = rows.filter((r) => r.status === "paid").length;

  return (
    <>
      <TestBanner on={t.is_test} />
      <p className="meta"><Link href={`/tournaments/${t.slug}`}>← Tournament details</Link></p>
      <h1>{t.name}: entry list</h1>
      <p className="meta">{dateRange(t.start_date, t.end_date)} · {t.center_name}</p>
      <div className="grid three" style={{ marginBottom: "1rem" }}>
        <div className="stat"><div className="v">{rows.length}</div><div className="l">{doubles ? "Teams registered" : "Registered"}</div></div>
        <div className="stat"><div className="v">{paid}</div><div className="l">Paid</div></div>
        <div className="stat"><div className="v">{rows.length - paid}</div><div className="l">Awaiting payment</div></div>
      </div>
      <p className="hint">
        Paid entries are confirmed. Unpaid entries hold their spot for a few days while the payment is matched. Don't see
        your bowler, or think a payment is missing? Contact the tournament director.
      </p>
      {!signedIn && rows.length > 0 && (
        <p className="hint"><Link href={`/login?next=/tournaments/${t.slug}/entries`}>Sign in</Link> to see full names.</p>
      )}
      {rows.length === 0 && <div className="card meta">No one has registered yet.</div>}
      {groups.map((g) => (
        <div className="card table-wrap" key={g}>
          <h3>{g} <span className="meta">({rows.filter((r) => r.division === g).length})</span></h3>
          <table>
            <thead><tr><th>{doubles ? "Team" : "Bowler"}</th><th>Squad</th><th>Payment</th></tr></thead>
            <tbody>
              {rows.filter((r) => r.division === g).map((r, i) => (
                <tr key={i}>
                  <td>{r.names}</td>
                  <td>{r.squad ?? ""}</td>
                  <td><span className={`badge ${r.status}`}>{r.status === "paid" ? "Paid" : "Unpaid"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
