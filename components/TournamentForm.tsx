import type { Tournament } from "@/lib/types";
import { DEFAULT_YOUTH_WAIVER } from "@/lib/format";
import { flyerUrl } from "@/lib/flyer";
import FlyerField from "./FlyerField";

const DEFAULT_DIVISIONS = "U12, U15, U18, U20";

export default function TournamentForm({ action, t }: { action: (fd: FormData) => Promise<void>; t?: Tournament }) {
  return (
    <form action={action} className="card">
      {t && <input type="hidden" name="id" value={t.id} />}
      <label className="inline" style={{ marginTop: 0 }}>
        <input type="checkbox" name="is_test" defaultChecked={!!t?.is_test} />
        <span><strong>Test event</strong> <span className="hint">Only admins can see it, register, score and sign forms. It isn&apos;t counted in averages or money totals. Cancel test entries before unchecking this.</span></span>
      </label>
      <label htmlFor="kind">Type</label>
      <select id="kind" name="kind" defaultValue={t?.kind ?? "youth"}>
        <option value="youth">Youth tournament (youth page)</option>
        <option value="adult">Adult tournament (adult page)</option>
      </select>
      <label htmlFor="name">Tournament name</label>
      <input id="name" name="name" defaultValue={t?.name} required placeholder="Spring Scholarship Classic" />
      <div className="grid two">
        <div><label htmlFor="start_date">Start date</label><input id="start_date" name="start_date" type="date" defaultValue={t?.start_date} required /></div>
        <div><label htmlFor="end_date">End date <span className="hint">(if more than one day)</span></label><input id="end_date" name="end_date" type="date" defaultValue={t?.end_date ?? ""} /></div>
        <div><label htmlFor="center_name">Bowling center</label><input id="center_name" name="center_name" defaultValue={t?.center_name} required /></div>
        <div><label htmlFor="center_address">Center address</label><input id="center_address" name="center_address" defaultValue={t?.center_address ?? ""} /></div>
        <div><label htmlFor="entry_fee">Entry fee ($) <span className="hint">(per bowler, or per team for doubles)</span></label><input id="entry_fee" name="entry_fee" inputMode="decimal" defaultValue={t ? (t.entry_fee_cents / 100).toString() : ""} required /></div>
        <div><label htmlFor="capacity">Spots available <span className="hint">(teams for doubles; blank for no limit)</span></label><input id="capacity" name="capacity" type="number" min={1} defaultValue={t?.capacity ?? ""} /></div>
        <div><label htmlFor="games">Games per bowler</label><input id="games" name="games" type="number" min={1} max={30} defaultValue={t?.games ?? 6} /></div>
        <div><label htmlFor="registration_closes">Registration closes</label><input id="registration_closes" name="registration_closes" type="datetime-local" defaultValue={t?.registration_closes ?? ""} /></div>
      </div>
      <details className="card" style={{ background: "var(--card-2)", marginTop: "1rem" }} open={!!t?.is_doubles}>
        <summary><strong>Adult/junior doubles and side pots</strong></summary>
        <label className="inline">
          <input type="checkbox" name="is_doubles" defaultChecked={!!t?.is_doubles} />
          <span>This is a doubles event: one adult and one junior enter as a team, and their pins are added together</span>
        </label>
        <p className="hint">The event page tells families the doubles pays juniors in SMART scholarship and pays no cash to anyone. Don&apos;t change this after teams have entered.</p>
        <label htmlFor="side_pots">Side pots <span className="hint">(doubles events only, one per line with the price)</span></label>
        <textarea id="side_pots" name="side_pots" defaultValue={t?.side_pots ?? ""} placeholder={"High game: $10\nHigh series: $10"} />
        <p className="hint">Each bowler picks their own at sign-up. Adults win cash; juniors win SMART scholarship.</p>
      </details>
      <label htmlFor="format">Format</label>
      <input id="format" name="format" defaultValue={t?.format ?? ""} placeholder="e.g. 6 games scratch, standings by age division" />
      <label htmlFor="divisions">Divisions <span className="hint">(separate with commas; standings are kept per division)</span></label>
      <input id="divisions" name="divisions" defaultValue={t?.divisions ?? DEFAULT_DIVISIONS} required />
      <p className="hint">Age divisions such as U12, U15, U18, U20, with Boys and Girls if you split them. For an event without divisions, enter one, such as Open.</p>
      <label htmlFor="description">Details for families</label>
      <textarea id="description" name="description" defaultValue={t?.description ?? ""} placeholder="Check-in time, squad times, oil pattern, dress code, refund policy…" />
      <FlyerField current={t ? flyerUrl(t) : null} />
      <label htmlFor="scholarship_info">Scholarship awards</label>
      <input id="scholarship_info" name="scholarship_info" defaultValue={t?.scholarship_info ?? ""} placeholder="e.g. 1 in 4 entries cashes in scholarship dollars" />
      <label htmlFor="jr_gold_spots">Junior Gold spots</label>
      <input id="jr_gold_spots" name="jr_gold_spots" defaultValue={t?.jr_gold_spots ?? ""} placeholder="e.g. Top 10% in each division earn a spot at Junior Gold" />
      <details className="card" style={{ background: "var(--card-2)", marginTop: "1rem" }}>
        <summary><strong>Adult tournaments: youth bowlers and waiver</strong></summary>
        <label className="inline">
          <input type="checkbox" name="allow_youth" defaultChecked={t ? !!t.allow_youth : true} />
          <span>Let bowlers under 18 enter adult tournaments with a parent or guardian waiver</span>
        </label>
        <label htmlFor="youth_waiver">Youth waiver wording <span className="hint">(the draft below needs your review, ideally a lawyer's)</span></label>
        <textarea id="youth_waiver" name="youth_waiver" defaultValue={t?.youth_waiver ?? DEFAULT_YOUTH_WAIVER} style={{ minHeight: 220 }} />
      </details>
      <details className="card" style={{ background: "var(--card-2)", marginTop: "1rem" }} open={!t || t.lineage_per_game_cents != null || t.hosting_per_entry_cents != null}>
        <summary><strong>Public money breakdown</strong></summary>
        <p className="hint">Shows on the tournament page for everyone and updates as entries are marked paid: entry fees received, lineage paid to the center, the TBT hosting share, and the prize money returned, which is what&apos;s left of the entry fees plus any added or sponsor money.</p>
        <label className="inline">
          <input type="checkbox" name="show_money" defaultChecked={t ? !!t.show_money : true} />
          <span>Show the money breakdown on the public tournament page</span>
        </label>
        <div className="grid two">
          <div><label htmlFor="lineage_per_game">Lineage per game ($) <span className="hint">(paid to the center)</span></label><input id="lineage_per_game" name="lineage_per_game" inputMode="decimal" defaultValue={t?.lineage_per_game_cents != null ? (t.lineage_per_game_cents / 100).toString() : ""} placeholder="e.g. 4" /></div>
          <div><label htmlFor="hosting_per_entry">TBT hosting per entry ($) <span className="hint">(expense money to the TBT team)</span></label><input id="hosting_per_entry" name="hosting_per_entry" inputMode="decimal" defaultValue={t?.hosting_per_entry_cents != null ? (t.hosting_per_entry_cents / 100).toString() : ""} placeholder="e.g. 10" /></div>
          <div><label htmlFor="added_money">Added or sponsor money ($)</label><input id="added_money" name="added_money" inputMode="decimal" defaultValue={t && t.added_money_cents ? (t.added_money_cents / 100).toString() : ""} placeholder="e.g. 500" /></div>
          <div><label htmlFor="added_money_note">Who added it <span className="hint">(shown publicly)</span></label><input id="added_money_note" name="added_money_note" defaultValue={t?.added_money_note ?? ""} placeholder="e.g. Sunset Lanes" /></div>
        </div>
      </details>
      <div className="grid two">
        <div>
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={t?.status ?? "draft"}>
            <option value="draft">Draft (hidden from families)</option>
            <option value="open">Registration open</option>
            <option value="closed">Registration closed</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div>
          <label className="inline" style={{ marginTop: "2.2rem" }}>
            <input type="checkbox" name="live_scoring" defaultChecked={t ? !!t.live_scoring : true} />
            <span>Show a public live scores page</span>
          </label>
        </div>
      </div>
      <div className="form-actions"><button className="btn" type="submit">{t ? "Save changes" : "Create tournament"}</button></div>
    </form>
  );
}
