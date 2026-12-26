import Link from "next/link";
import { notFound } from "next/navigation";
import Flash from "@/components/Flash";
import StatusBadge from "@/components/StatusBadge";
import { entriesForTournament, tournamentById, tournamentStats } from "@/lib/data";
import { ageOnAugustFirst, dateRange, money, seasonStartYearFor } from "@/lib/format";
import { saveAssignments, setEntryStatus } from "@/app/actions/admin";
import { METHOD_LABELS } from "@/lib/manualpay";

export const metadata = { title: "Entries" };
export const dynamic = "force-dynamic";

const FILTERS = [
  ["all", "All"],
  ["paid", "Paid"],
  ["manual", "Waiting on Venmo, Cash App, Zelle"],
  ["pending", "All unpaid"],
  ["cancelled", "Cancelled"],
  ["refunded", "Refunded"],
] as const;

export default async function AdminTournament({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const t = await tournamentById(Number(id));
  if (!t) notFound();
  const filter = sp.show ?? "all";
  const q = (sp.q ?? "").trim();
  const [entries, stats] = await Promise.all([entriesForTournament(t.id, filter, q), tournamentStats(t.id)]);
  const season = seasonStartYearFor(t.start_date);
  const qs = new URLSearchParams({ ...(filter !== "all" ? { show: filter } : {}), ...(q ? { q } : {}) }).toString();
  const here = `/admin/tournaments/${t.id}${qs ? `?${qs}` : ""}`;

  const byDivision = new Map<string, number>();
  for (const e of entries) if (e.status === "paid") byDivision.set(e.division, (byDivision.get(e.division) ?? 0) + 1);

  return (
    <>
      <div className="spread">
        <div>
          <h1>{t.name}</h1>
          <p className="meta">{t.kind === "adult" ? "Adult tournament · " : ""}{dateRange(t.start_date, t.end_date)} · {t.center_name} · <StatusBadge status={t.status} /></p>
        </div>
        <div className="row">
          <Link className="btn ghost small" href={`/admin/tournaments/${t.id}/edit`}>Edit details</Link>
          <Link className="btn ghost small" href={`/admin/tournaments/${t.id}/export`}>Download entries (CSV)</Link>
          <Link className="btn small" href={`/admin/tournaments/${t.id}/scoring`}>Live scoring</Link>
          {t.status !== "draft" && <Link className="btn ghost small" href={`/tournaments/${t.slug}`}>Public page</Link>}
          {t.status !== "draft" && <Link className="btn ghost small" href={`/tournaments/${t.slug}/entries`}>Public entry list</Link>}
        </div>
      </div>
      <Flash searchParams={searchParams} />

      <div className="grid four" style={{ marginBottom: "1rem" }}>
        <div className="stat"><div className="v">{stats.paid}{t.capacity ? <span className="meta"> / {t.capacity}</span> : null}</div><div className="l">Paid entries</div></div>
        <div className="stat"><div className="v">{stats.pending}</div><div className="l">Unpaid{stats.manual ? ` (${stats.manual} sending by app)` : ""}</div></div>
        <div className="stat"><div className="v">{money(stats.revenue)}</div><div className="l">Collected</div></div>
        <div className="stat"><div className="v">{stats.cancelled}</div><div className="l">Cancelled or refunded</div></div>
      </div>

      {byDivision.size > 0 && filter === "all" && (
        <p className="meta">
          Paid by division: {[...byDivision.entries()].map(([d, n]) => `${d} ${n}`).join(" · ")}
        </p>
      )}

      <div className="tabs">
        {FILTERS.map(([k, label]) => (
          <Link key={k} className={filter === k ? "on" : ""} href={`/admin/tournaments/${t.id}${k === "all" ? "" : `?show=${k}`}`}>{label}</Link>
        ))}
      </div>

      <form className="row" style={{ marginBottom: "1rem" }}>
        {filter !== "all" && <input type="hidden" name="show" value={filter} />}
        <input name="q" defaultValue={q} placeholder="Payment code (TBT-…), bowler or parent" style={{ maxWidth: 340 }} aria-label="Search entries" />
        <button className="btn small" type="submit">Find</button>
        {q && <Link href={`/admin/tournaments/${t.id}${filter !== "all" ? `?show=${filter}` : ""}`}>Clear</Link>}
      </form>

      <form id="assign" action={saveAssignments}>
        <input type="hidden" name="back" value={here} />
      </form>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Bowler</th><th>Division</th><th>Parent or guardian</th><th>Payment</th>
              <th>Squad</th><th>Lane</th><th>Manage</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <td>
                  <strong>{e.bowler_first} {e.bowler_last}</strong>
                  <div className="meta">
                    {e.category}, age {ageOnAugustFirst(e.date_of_birth, season)}
                    {e.average ? ` · ${e.average} avg` : ""}
                    {e.usbc_id ? ` · USBC ${e.usbc_id}` : ""}
                  </div>
                  {e.waiver_name && <div className="meta">Youth waiver: {e.waiver_name}, {new Date(e.waiver_at!).toLocaleDateString("en-US")}</div>}
                </td>
                <td>{e.division}</td>
                <td>
                  {e.account_first} {e.account_last}
                  <div className="meta"><a href={`mailto:${e.account_email}`}>{e.account_email}</a>{e.account_phone ? ` · ${e.account_phone}` : ""}</div>
                </td>
                <td>
                  <StatusBadge status={e.status} />
                  <div className="meta">{money(e.amount_cents)}{e.payment_method ? ` · ${METHOD_LABELS[e.payment_method] ?? e.payment_method}` : ""}</div>
                  {e.payment_ref && <div className="meta">Code <strong>{e.payment_ref}</strong></div>}
                </td>
                <td><input form="assign" name={`squad_${e.id}`} defaultValue={e.squad ?? ""} style={{ width: 70 }} aria-label="Squad" /></td>
                <td><input form="assign" name={`lane_${e.id}`} defaultValue={e.lane ?? ""} style={{ width: 60 }} aria-label="Lane" /></td>
                <td>
                  <form action={setEntryStatus} className="row" style={{ flexWrap: "nowrap" }}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="back" value={here} />
                    <select name="action" aria-label="Action" style={{ width: 180 }} defaultValue="">
                      <option value="" disabled>Choose…</option>
                      {e.status !== "paid" && e.payment_method && ["venmo", "cashapp", "zelle"].includes(e.payment_method) && (
                        <option value={e.payment_method}>Got the {METHOD_LABELS[e.payment_method]} payment</option>
                      )}
                      {e.status !== "paid" && <option value="cash">Mark paid: cash</option>}
                      {e.status !== "paid" && <option value="check">Mark paid: check</option>}
                      {e.status !== "paid" && <option value="comp">Mark paid: free entry</option>}
                      {e.status !== "paid" && !e.payment_ref && <option value="venmo">Mark paid: Venmo</option>}
                      {e.status !== "paid" && !e.payment_ref && <option value="cashapp">Mark paid: Cash App</option>}
                      {e.status !== "paid" && !e.payment_ref && <option value="zelle">Mark paid: Zelle</option>}
                      {e.status === "paid" && <option value="refund">Refund</option>}
                      {e.status !== "cancelled" && e.status !== "refunded" && <option value="cancel">Cancel, no refund</option>}
                    </select>
                    <button className="btn small" type="submit">Go</button>
                  </form>
                </td>
              </tr>
            ))}
            {entries.length === 0 && <tr><td colSpan={7} className="meta">No entries here yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {entries.length > 0 && (
        <button className="btn" type="submit" form="assign">Save squads and lanes</button>
      )}
    </>
  );
}
