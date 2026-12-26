import { all } from "@/lib/db";
import { ageOnAugustFirst, seasonStartYearFor } from "@/lib/format";

export const metadata = { title: "Families and bowlers" };
export const dynamic = "force-dynamic";

type Row = {
  user_id: number; email: string; first_name: string; last_name: string; phone: string | null;
  bowler_id: number | null; b_first: string | null; b_last: string | null; date_of_birth: string | null;
  category: string | null; average: number | null; entries: number;
};

export default async function Accounts({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const like = `%${q}%`;
  const rows = await all<Row>(
    `SELECT u.id AS user_id, u.email, u.first_name, u.last_name, u.phone,
            b.id AS bowler_id, b.first_name AS b_first, b.last_name AS b_last, b.date_of_birth, b.category, b.average,
            (SELECT COUNT(*) FROM entries e WHERE e.bowler_id = b.id AND e.status = 'paid') AS entries
     FROM users u LEFT JOIN bowlers b ON b.user_id = u.id
     ${q ? "WHERE u.email LIKE ? OR u.first_name || ' ' || u.last_name LIKE ? OR b.first_name || ' ' || b.last_name LIKE ?" : ""}
     ORDER BY u.last_name, u.first_name, b.first_name LIMIT 500`,
    q ? [like, like, like] : [],
  );
  const season = seasonStartYearFor(new Date().toISOString().slice(0, 10));
  return (
    <>
      <h1>Families and bowlers</h1>
      <form className="row" style={{ marginBottom: "1rem" }}>
        <input name="q" defaultValue={q} placeholder="Search by name or email" style={{ maxWidth: 320 }} />
        <button className="btn" type="submit">Search</button>
      </form>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Account</th><th>Bowler</th><th>Boys/Girls</th><th>Age</th><th>Average</th><th className="num">Paid entries</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={`${r.user_id}-${r.bowler_id ?? i}`}>
                <td>{r.first_name} {r.last_name}<div className="meta">{r.email}{r.phone ? ` · ${r.phone}` : ""}</div></td>
                <td>{r.b_first ? `${r.b_first} ${r.b_last}` : <span className="meta">No bowlers yet</span>}</td>
                <td>{r.category ?? ""}</td>
                <td>{r.date_of_birth ? ageOnAugustFirst(r.date_of_birth, season) : ""}</td>
                <td>{r.average ?? ""}</td>
                <td className="num">{r.bowler_id ? r.entries : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
