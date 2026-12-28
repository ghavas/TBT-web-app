import { money } from "@/lib/format";
import type { Tournament } from "@/lib/types";

// Public money breakdown for an event. Entry fees count paid entries only. Lineage and the TBT hosting share come out
// of the entry fees; what's left, plus any added or sponsor money, is the prize money returned to bowlers:
// cash for adults, and a USBC SMART scholarship for youth bowlers.
export default function MoneyTracker({ t, paid, received, youth, adults }: { t: Tournament; paid: number; received: number; youth: number; adults: number }) {
  if (!t.show_money) return null;
  const doubles = !!t.is_doubles; // paid counts teams, and each team is two bowlers
  const unit = (n: number) => (doubles ? (n === 1 ? "team" : "teams") : n === 1 ? "entry" : "entries");
  const lineage = paid * (doubles ? 2 : 1) * t.games * (t.lineage_per_game_cents ?? 0);
  const hosting = paid * (t.hosting_per_entry_cents ?? 0);
  const fromEntries = Math.max(0, received - lineage - hosting);
  const added = t.added_money_cents ?? 0;
  const prize = fromEntries + added;
  const set = t.lineage_per_game_cents != null || t.hosting_per_entry_cents != null;
  const full = t.capacity ? t.capacity * t.entry_fee_cents : null;
  const pct = full ? Math.min(100, Math.round((received / full) * 100)) : null;
  const share = (x: number) => (received ? `${Math.round((x / received) * 100)}%` : "0%");
  const youthEvent = t.kind === "youth";
  return (
    <div className="card money">
      <h3>Where the money goes</h3>
      <p className="hint" style={{ marginTop: "-.3rem" }}>Updated as entries are paid. {paid} paid {unit(paid)} so far.{doubles ? " Side pots aren't included; that money goes back to the side pot winners." : ""}</p>
      <div className="grid four">
        <div className="stat"><div className="v">{money(received)}</div><div className="l">Entry fees received</div></div>
        <div className="stat"><div className="v">{set ? money(lineage) : "TBA"}</div><div className="l">Lineage to the center</div></div>
        <div className="stat"><div className="v">{set ? money(hosting) : "TBA"}</div><div className="l">TBT hosting</div></div>
        <div className="stat"><div className="v">{set ? money(prize) : "TBA"}</div><div className="l">Prize money returned</div></div>
      </div>
      {set && received > 0 && (
        <div className="split" aria-label="How entry fees are split">
          <span className="s-lineage" style={{ width: share(lineage) }} title="Lineage" />
          <span className="s-hosting" style={{ width: share(hosting) }} title="TBT hosting" />
          <span className="s-prize" style={{ width: share(fromEntries) }} title="Prize money" />
        </div>
      )}
      <table style={{ marginTop: ".8rem" }}>
        <tbody>
          <tr><th>Entry fees</th><td className="num">{money(received)}</td><td className="meta">{paid} × {money(t.entry_fee_cents)}</td></tr>
          {t.lineage_per_game_cents != null && <tr><th>Lineage</th><td className="num">{money(lineage)}</td><td className="meta">{money(t.lineage_per_game_cents)} a game × {t.games} games × {doubles ? `2 bowlers × ${paid}` : paid}, paid to {t.center_name}</td></tr>}
          {t.hosting_per_entry_cents != null && <tr><th>TBT hosting</th><td className="num">{money(hosting)}</td><td className="meta">{money(t.hosting_per_entry_cents)} per {doubles ? "team" : "entry"} to the TBT team for running the event</td></tr>}
          {set && <tr><th>Prize money from entries</th><td className="num">{money(fromEntries)}</td><td className="meta">What&apos;s left of the entry fees</td></tr>}
          {added > 0 && <tr><th>Added or sponsor money</th><td className="num">{money(added)}</td><td className="meta">{t.added_money_note ?? ""}</td></tr>}
          {set && <tr><th>Prize money returned</th><td className="num"><strong>{money(prize)}</strong></td><td className="meta">{doubles ? "Doubles: paid to juniors as USBC SMART scholarships, no cash" : youthEvent ? "Youth event: paid as USBC SMART scholarships" : "Adult event: paid as cash (youth bowlers who signed the Rule 400 waiver get SMART scholarship)"}</td></tr>}
        </tbody>
      </table>
      <p className="meta" style={{ marginTop: ".6rem" }}>
        {doubles
          ? "Doubles prize money goes to juniors' SMART scholarship accounts. Adults win cash only in the side pots."
          : youthEvent
          ? `${paid} youth ${paid === 1 ? "entry" : "entries"}: prizes go to SMART scholarship accounts.`
          : youth
            ? `${adults} adult ${adults === 1 ? "entry" : "entries"} paid in cash and ${youth} youth ${youth === 1 ? "entry" : "entries"} paid as SMART scholarship.`
            : `${paid} ${paid === 1 ? "entry" : "entries"}: prizes paid in cash.`}
      </p>
      {pct !== null && (
        <div style={{ marginTop: ".4rem" }}>
          <div className="meta">{money(received)} of {money(full!)} if every spot fills</div>
          <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Entry fees received">
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
