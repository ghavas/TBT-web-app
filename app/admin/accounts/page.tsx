import Link from "next/link";
import Flash from "@/components/Flash";
import { all } from "@/lib/db";
import { bowlsIn, bowlsInCutoffYear, genderLabel } from "@/lib/format";
import { setBowlerFamily } from "@/app/actions/admin";

export const metadata = { title: "Bowler accounts" };
export const dynamic = "force-dynamic";

type Row = {
  user_id: number; email: string; first_name: string; last_name: string; phone: string | null;
  bowler_id: number | null; b_first: string | null; b_last: string | null; date_of_birth: string | null;
  category: string | null; average: number | null; usbc_id: string | null; is_family: number | null; is_senior: number | null; entries: number;
};

export default async function Accounts({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const onlyUnregistered = sp.show === "unregistered";
  const like = `%${q}%`;
  const where: string[] = [];
  const args: string[] = [];
  if (q) { where.push("(u.email LIKE ? OR u.first_name || ' ' || u.last_name LIKE ? OR b.first_name || ' ' || b.last_name LIKE ?)"); args.push(like, like, like); }
  if (onlyUnregistered) where.push("b.is_family = 0");
  const rows = await all<Row>(
    `SELECT u.id AS user_id, u.email, u.first_name, u.last_name, u.phone,
            b.id AS bowler_id, b.first_name AS b_first, b.last_name AS b_last, b.date_of_birth, b.category, b.average, b.usbc_id, b.is_family, b.is_senior,
            (SELECT COUNT(*) FROM entries e WHERE e.bowler_id = b.id AND e.status = 'paid') AS entries
     FROM users u LEFT JOIN bowlers b ON b.user_id = u.id
     ${where.length ? "WHERE " + where.join(" AND ") : ""}
     ORDER BY u.last_name, u.first_name, b.first_name LIMIT 500`,
    args,
  );
  const cutoff = bowlsInCutoffYear();
  const backTo = `/admin/accounts${onlyUnregistered || q ? "?" + new URLSearchParams({ ...(q ? { q } : {}), ...(onlyUnregistered ? { show: "unregistered" } : {}) }).toString() : ""}`;
  return (
    <>
      <h1>Bowler accounts</h1>
      <Flash searchParams={searchParams} />
      <div className="tabs">
        <Link className={onlyUnregistered ? "" : "on"} href="/admin/accounts">All bowlers</Link>
        <Link className={onlyUnregistered ? "on" : ""} href="/admin/accounts?show=unregistered">Not registered</Link>
      </div>
      {onlyUnregistered && (
        <p className="hint">
          These bowlers were added by someone outside their family. Contact the account holder to find the bowler&apos;s family,
          then mark them registered once their scores are going under the right family name.
        </p>
      )}
      <form className="row" style={{ marginBottom: "1rem" }}>
        {onlyUnregistered && <input type="hidden" name="show" value="unregistered" />}
        <input name="q" defaultValue={q} placeholder="Search by name or email" style={{ maxWidth: 320 }} />
        <button className="btn" type="submit">Search</button>
      </form>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Account holder</th><th>Bowler</th><th>Bowls in</th><th>Gender</th><th>Age Aug 1, {cutoff}</th><th>Entering average</th><th>USBC ID</th><th className="num">Paid entries</th><th></th></tr></thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={9} className="meta">{onlyUnregistered ? "Every bowler is registered with their family." : "No accounts match."}</td></tr>
            )}
            {rows.map((r, i) => (
              <tr key={`${r.user_id}-${r.bowler_id ?? i}`}>
                <td>{r.first_name} {r.last_name}<div className="meta">{r.email}{r.phone ? ` · ${r.phone}` : ""}</div></td>
                <td>
                  {r.b_first ? `${r.b_first} ${r.b_last}` : <span className="meta">No bowlers yet</span>}
                  {r.is_family === 0 && <div><span className="badge pending">Not registered</span></div>}
                </td>
                <td>{r.date_of_birth !== null ? bowlsIn(r.date_of_birth, cutoff, r.is_senior).label : ""}</td>
                <td>{r.category ? genderLabel({ date_of_birth: r.date_of_birth ?? "", category: r.category }) : ""}</td>
                <td>{r.date_of_birth ? bowlsIn(r.date_of_birth, cutoff).age : ""}</td>
                <td>{r.average ?? ""}</td>
                <td>{r.usbc_id ?? (r.bowler_id ? <span className="meta">None given</span> : "")}</td>
                <td className="num">{r.bowler_id ? r.entries : ""}</td>
                <td>
                  {r.bowler_id && r.is_family === 0 && (
                    <form action={setBowlerFamily}>
                      <input type="hidden" name="bowler_id" value={r.bowler_id} />
                      <input type="hidden" name="is_family" value="1" />
                      <input type="hidden" name="back" value={backTo} />
                      <button className="btn small" type="submit">Mark registered</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">Bowls in: Youth if 18 or under on Aug 1, {cutoff}; Adult if older; Adult* marks Senior, over 50.</p>
    </>
  );
}
