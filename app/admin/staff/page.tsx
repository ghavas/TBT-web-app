import Flash from "@/components/Flash";
import { all } from "@/lib/db";
import { setScorekeeper } from "@/app/actions/admin";

export const metadata = { title: "Scorekeepers" };
export const dynamic = "force-dynamic";

export default async function Staff({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const keepers = await all<{ email: string; first_name: string; last_name: string }>(
    "SELECT email, first_name, last_name FROM users WHERE role = 'scorekeeper' ORDER BY first_name",
  );
  return (
    <div style={{ maxWidth: 760 }}>
      <h1>Scorekeepers</h1>
      <Flash searchParams={searchParams} />
      <div className="card">
        <h3>What a scorekeeper can do</h3>
        <ul className="meta">
          <li>Open the scorekeeper dashboard and enter or fix final game scores for any event</li>
          <li>See paid bowlers' names, divisions, squads and lanes</li>
        </ul>
        <h3>What they can't do</h3>
        <ul className="meta">
          <li>See payments, money collected, payment codes or parents' contact details</li>
          <li>Change tournaments, entries, squads or lanes, or download spreadsheets</li>
        </ul>
      </div>
      <form action={setScorekeeper} className="card">
        <input type="hidden" name="action" value="add" />
        <label htmlFor="email">Add a scorekeeper by the email on their account</label>
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <input id="email" name="email" type="email" required placeholder="name@example.com" />
          <button className="btn" type="submit">Add</button>
        </div>
        <p className="hint">They create a regular account first at Create account, then you add them here.</p>
      </form>
      <div className="card">
        <h3>Current scorekeepers</h3>
        <p className="meta">You can already enter scores: every admin has the scorekeeper role automatically.</p>
        {keepers.length === 0 && <p className="meta">No other scorekeepers yet.</p>}
        <table>
          <tbody>
            {keepers.map((k) => (
              <tr key={k.email}>
                <td>{k.first_name} {k.last_name}<div className="meta">{k.email}</div></td>
                <td style={{ textAlign: "right" }}>
                  <form action={setScorekeeper}>
                    <input type="hidden" name="email" value={k.email} />
                    <input type="hidden" name="action" value="remove" />
                    <button className="btn ghost small" type="submit">Remove</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
