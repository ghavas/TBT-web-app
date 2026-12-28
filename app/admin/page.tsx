import Link from "next/link";
import Flash from "@/components/Flash";
import TournamentMenu from "@/components/TournamentMenu";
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
  const unregistered = await get<{ n: number }>("SELECT COUNT(*) AS n FROM bowlers WHERE is_family = 0");
  const totalPaid = stats.reduce((s, x, i) => s + (tournaments[i].is_test ? 0 : x.paid), 0);
  const revenue = stats.reduce((s, x, i) => s + (tournaments[i].is_test ? 0 : x.revenue), 0);

  return (
    <>
      <h1>Tournament dashboard</h1>
      <Flash searchParams={searchParams} />
      {(unregistered?.n ?? 0) > 0 && (
        <div className="alert info">
          {unregistered!.n === 1 ? "1 bowler was" : `${unregistered!.n} bowlers were`} added by someone outside their family and {unregistered!.n === 1 ? "is" : "are"} marked Not registered.{" "}
          <Link href="/admin/accounts?show=unregistered">See who to contact</Link>
        </div>
      )}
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
        <div className="stat"><div className="v">{families?.n ?? 0}</div><div className="l">Bowler accounts</div></div>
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
                <td><StatusBadge status={t.status} />{!!t.is_test && <div><span className="badge test">Test event</span></div>}</td>
                <td className="num">{stats[i].paid}{t.capacity ? ` / ${t.capacity}` : ""}</td>
                <td className="num">{stats[i].pending}</td>
                <td className="num">{stats[i].manual ? <Link href={`/admin/tournaments/${t.id}?show=manual`}>{stats[i].manual}</Link> : 0}</td>
                <td className="num">{money(stats[i].revenue)}</td>
                <td className="num"><TournamentMenu t={t} small /></td>
              </tr>
            ))}
            {tournaments.length === 0 && <tr><td colSpan={7} className="meta">No tournaments yet. <Link href="/admin/tournaments/new">Create your first one</Link>.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
