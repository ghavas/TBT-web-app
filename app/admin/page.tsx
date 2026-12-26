import Link from "next/link";
import Flash from "@/components/Flash";
import StatusBadge from "@/components/StatusBadge";
import { listTournaments, tournamentStats } from "@/lib/data";
import { get } from "@/lib/db";
import { dateRange, money } from "@/lib/format";
import { demoPaymentsAllowed, stripeClient } from "@/lib/payments";
import { manualMethods } from "@/lib/manualpay";

export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const tournaments = await listTournaments({ includeDrafts: true });
  const stats = await Promise.all(tournaments.map((t) => tournamentStats(t.id)));
  const families = await get<{ n: number }>("SELECT COUNT(*) AS n FROM users");
  const bowlers = await get<{ n: number }>("SELECT COUNT(*) AS n FROM bowlers");
  const totalPaid = stats.reduce((s, x) => s + x.paid, 0);
  const revenue = stats.reduce((s, x) => s + x.revenue, 0);

  return (
    <>
      <div className="spread">
        <h1>Tournament dashboard</h1>
        <Link className="btn" href="/admin/tournaments/new">New tournament</Link>
      </div>
      <Flash searchParams={searchParams} />
      {!stripeClient() && manualMethods().length === 0 && (
        <div className="alert info">
          {demoPaymentsAllowed()
            ? "No payment options are set up yet, so checkout runs in test mode and no money moves."
            : "No payment options are set up. Add your Venmo, Cash App or Zelle details to take entry fees."}
        </div>
      )}
      {manualMethods().length > 0 && (
        <div className="alert info">
          Families pay with {manualMethods().map((m) => m.label).join(", ")}. When a payment arrives, find its code on the
          tournament's entries page and mark it paid.
        </div>
      )}
      <div className="grid four" style={{ marginBottom: "1rem" }}>
        <div className="stat"><div className="v">{totalPaid}</div><div className="l">Paid entries</div></div>
        <div className="stat"><div className="v">{money(revenue)}</div><div className="l">Entry fees collected</div></div>
        <div className="stat"><div className="v">{families?.n ?? 0}</div><div className="l">Family accounts</div></div>
        <div className="stat"><div className="v">{bowlers?.n ?? 0}</div><div className="l">Bowlers</div></div>
      </div>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Tournament</th><th>Status</th><th className="num">Paid</th><th className="num">Unpaid</th><th className="num">Sending by app</th><th className="num">Collected</th><th></th></tr>
          </thead>
          <tbody>
            {tournaments.map((t, i) => (
              <tr key={t.id}>
                <td>
                  <Link href={`/admin/tournaments/${t.id}`}><strong>{t.name}</strong></Link>
                  <div className="meta">{t.kind === "adult" ? "Adult · " : ""}{dateRange(t.start_date, t.end_date)} · {t.center_name}</div>
                </td>
                <td><StatusBadge status={t.status} /></td>
                <td className="num">{stats[i].paid}{t.capacity ? ` / ${t.capacity}` : ""}</td>
                <td className="num">{stats[i].pending}</td>
                <td className="num">{stats[i].manual ? <Link href={`/admin/tournaments/${t.id}?show=manual`}>{stats[i].manual}</Link> : 0}</td>
                <td className="num">{money(stats[i].revenue)}</td>
                <td><Link href={`/admin/tournaments/${t.id}/scoring`}>Scoring</Link></td>
              </tr>
            ))}
            {tournaments.length === 0 && <tr><td colSpan={7} className="meta">No tournaments yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
