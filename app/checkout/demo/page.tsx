import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { entriesById } from "@/lib/data";
import { money } from "@/lib/format";
import { demoPaymentsAllowed } from "@/lib/payments";
import { demoPay } from "@/app/actions/checkout";

export const metadata = { title: "Test payment" };

export default async function DemoCheckout({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  if (!demoPaymentsAllowed()) redirect("/account");
  const sp = await searchParams;
  const ids = (sp.ids ?? "").split(",").map(Number).filter(Boolean);
  const rows = (await entriesById(ids)).filter((e) => e.user_id === user.id && e.status === "pending");
  const total = rows.reduce((s, e) => s + e.amount_cents, 0);
  return (
    <div className="narrow">
      <div className="alert info">
        Test mode. Stripe isn't connected yet, so this page stands in for the secure Stripe payment page. No money moves.
      </div>
      <div className="card">
        <h2>Order summary</h2>
        <table>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td>{e.tournament_name}<div className="meta">{e.bowler_first} {e.bowler_last} · {e.division}</div></td>
                <td className="num">{money(e.amount_cents)}</td>
              </tr>
            ))}
            <tr><th>Total</th><th className="num">{money(total)}</th></tr>
          </tbody>
        </table>
        <form action={demoPay} className="form-actions">
          <input type="hidden" name="ids" value={rows.map((e) => e.id).join(",")} />
          <button className="btn gold block" type="submit" disabled={!rows.length}>Pay {money(total)} (test)</button>
        </form>
      </div>
    </div>
  );
}
