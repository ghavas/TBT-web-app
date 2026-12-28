import TestBanner from "@/components/TestBanner";
import Link from "next/link";
import { notFound } from "next/navigation";
import Flash from "@/components/Flash";
import EntryContact from "@/components/EntryContact";
import EntryActionMenu from "@/components/EntryActionMenu";
import FilterMenu from "@/components/FilterMenu";
import StatusBadge from "@/components/StatusBadge";
import TournamentMenu from "@/components/TournamentMenu";
import { entriesForTournament, tournamentById, tournamentStats, type EntryRow } from "@/lib/data";
import { ageOnAugustFirst, dateRange, money, seasonStartYearFor, bowlsIn, genderLabel } from "@/lib/format";
import { saveAssignments, saveVideo, setEntryStatus } from "@/app/actions/admin";
import { consentNeeded } from "@/lib/consentdata";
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

function actionsFor(e: EntryRow) {
  const o: { value: string; label: string }[] = [];
  const method = e.payment_method ?? "";
  if (e.status !== "paid") {
    if (["venmo", "cashapp", "zelle"].includes(method)) o.push({ value: method, label: `Got the ${METHOD_LABELS[method]} payment` });
    o.push({ value: "cash", label: "Mark paid: cash" }, { value: "check", label: "Mark paid: check" }, { value: "comp", label: "Mark paid: free entry" });
    if (!e.payment_ref) for (const m of ["venmo", "cashapp", "zelle"]) if (m !== method) o.push({ value: m, label: `Mark paid: ${METHOD_LABELS[m]}` });
  } else o.push({ value: "refund", label: "Refund" });
  if (e.status !== "cancelled" && e.status !== "refunded") o.push({ value: "cancel", label: "Cancel, no refund" });
  if (consentNeeded(e) && !e.consent_signed_at) o.push({ value: "paper_consent", label: "Got the paper consent form" });
  return o;
}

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
      <TestBanner on={t.is_test} />
      <div className="spread">
        <div>
          <h1>{t.name}</h1>
          <p className="meta">{t.kind === "adult" ? "Adult tournament · " : ""}{dateRange(t.start_date, t.end_date)} · {t.center_name} · <StatusBadge status={t.status} /></p>
        </div>
        <TournamentMenu t={t} />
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

      <form action={saveVideo} className="card" key={t.video_url ?? ""}>
        <input type="hidden" name="id" value={t.id} />
        <label htmlFor="video_url" style={{ marginTop: 0 }}>Live video link <span className="hint">(Facebook Live or YouTube)</span></label>
        <div className="row">
          <input id="video_url" name="video_url" defaultValue={t.video_url ?? ""} placeholder="https://www.facebook.com/…/videos/…" style={{ flex: "1 1 260px", width: "auto" }} />
          <button className="btn" type="submit">Save video</button>
        </div>
        <p className="hint" style={{ margin: "0.5rem 0 0" }}>
          Go live first with the audience set to Public, then paste the link here. {t.live_scoring ? "Anyone can watch it on the live scores page, signed in or not." : "The live scores page is turned off for this tournament, so turn it on under Edit details for the video to show."} Clear the box and save to take it down.
        </p>
      </form>

      <div style={{ marginBottom: "0.75rem" }}>
        <FilterMenu base={`/admin/tournaments/${t.id}`} value={filter} options={FILTERS} />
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
              <th>Bowler</th><th>Division</th><th>Contact</th><th>Payment</th>
              <th>Squad</th><th>Lane</th><th>Manage</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <td>
                  <strong>{e.bowler_first} {e.bowler_last}</strong>
                  {e.is_family === 0 && <> <span className="badge pending">Not registered</span></>}
                  <div className="meta">
                    {bowlsIn(e.date_of_birth, undefined, e.is_senior).label}, {genderLabel(e)}{e.date_of_birth ? `, age ${ageOnAugustFirst(e.date_of_birth, season)}` : ""}
                    {e.average ? ` · ${e.average} avg` : ""}
                    {e.usbc_id ? ` · USBC ID ${e.usbc_id}` : bowlsIn(e.date_of_birth).label === "Youth" ? " · no USBC ID given" : ""}
                  </div>
                  {e.waiver_name && <div className="meta">Youth waiver: {e.waiver_name}, {new Date(e.waiver_at!).toLocaleDateString("en-US")}</div>}
                  {consentNeeded(e) && (
                    <div className="meta">
                      USBC Consent Form: {!e.consent_signed_at ? <span className="badge cancelled">Not signed</span>
                        : e.consent_method === "paper" ? <span className="badge paid">Paper form on file</span>
                        : <><span className="badge paid">Signed</span> <a href={`/consent/${e.id}/pdf`} target="_blank" rel="noreferrer">View</a></>}
                    </div>
                  )}
                  {e.rule400_name && <div className="meta"><span className="badge pending">Prize as SMART scholarship</span> Rule 400 waiver: {e.rule400_name}, {new Date(e.rule400_at!).toLocaleDateString("en-US")}</div>}
                </td>
                <td>{e.division}</td>
                <td>
                  <EntryContact e={e} />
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
                    <EntryActionMenu key={`${e.status}${e.consent_signed_at ?? ""}`} bowler={`${e.bowler_first} ${e.bowler_last}`} options={actionsFor(e)} />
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
