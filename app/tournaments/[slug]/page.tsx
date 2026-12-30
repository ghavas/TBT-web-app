import TestBanner from "@/components/TestBanner";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { registrationOpen, spotsTaken, tournamentBySlug, tournamentStats } from "@/lib/data";
import MoneyTracker from "@/components/MoneyTracker";
import { bowlsIn, dateLabel, dateRange, divisionsOf, money, seasonStartYearFor } from "@/lib/format";
import { all } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { entryPots, parsePots, potTotal } from "@/lib/doubles";
import { flyerUrl } from "@/lib/flyer";
import { liveHref } from "@/lib/livehost";
import { stripeClient } from "@/lib/payments";
import { manualMethods } from "@/lib/manualpay";

export const dynamic = "force-dynamic";

export default async function TournamentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = await tournamentBySlug(slug);
  if (!t || t.status === "draft") notFound();
  const user = await currentUser();
  const [taken, stats, paidRows] = await Promise.all([
    spotsTaken(t.id),
    tournamentStats(t.id),
    all<{ date_of_birth: string; amount_cents: number; side_pots: string | null }>("SELECT b.date_of_birth, e.amount_cents, e.side_pots FROM entries e JOIN bowlers b ON b.id = e.bowler_id WHERE e.tournament_id = ? AND e.status = 'paid'", [t.id]),
  ]);
  const season = seasonStartYearFor(t.start_date);
  const youthPaid = paidRows.filter((r) => bowlsIn(r.date_of_birth, season).label === "Youth").length;
  const doubles = !!t.is_doubles;
  const pots = doubles ? parsePots(t.side_pots).pots : [];
  // Side pot money goes back to the side pot winners, so it isn't part of the doubles prize money. Free entries paid nothing.
  const potMoney = paidRows.reduce((s, r) => s + (r.amount_cents ? potTotal(entryPots(r.side_pots)) : 0), 0);
  const full = !!t.capacity && taken >= t.capacity;
  const open = registrationOpen(t) && !full;
  const flyer = flyerUrl(t);
  const payOptions = [...(stripeClient() ? ["Card"] : []), ...manualMethods().map((m) => m.label)];

  return (
    <>
      <TestBanner on={t.is_test} />
      <div className="spread">
        <StatusBadge status={full && t.status === "open" ? "closed" : t.status} />
        <div className="row">
          <Link href={`/tournaments/${t.slug}/entries`} className="btn small ghost">Entry list</Link>
          {t.live_scoring ? (
            <Link href={liveHref(t)} className="btn small ghost">
              <span className="pulse" /> {t.video_url ? "Live scores and video" : "Live scores"}
            </Link>
          ) : null}
        </div>
      </div>
      <h1 style={{ marginTop: "0.6rem" }}>{t.name}</h1>
      {t.kind === "adult" && (
        <p className="meta">
          {doubles ? "Adult/junior doubles" : t.allow_youth ? "Youth bowlers under 18 may enter with a parent or guardian waiver" : "Bowlers 18 and older"}
        </p>
      )}
      <p className="meta">
        {dateRange(t.start_date, t.end_date)} · {t.center_name}
        {t.center_address ? `, ${t.center_address}` : ""}
      </p>

      <div className="grid two">
        <div className="card">
          <h3>Details</h3>
          {t.description?.split("\n").map((p, i) => <p key={i}>{p}</p>)}
          {t.scholarship_info && (
            <>
              <h3>Scholarships</h3>
              <p>{t.scholarship_info}</p>
            </>
          )}
          {doubles && (
            <>
              <h3>Prizes</h3>
              <p><strong>Doubles:</strong> juniors win SMART scholarship money. No cash is paid to anyone in the doubles.</p>
              {pots.length > 0 && <p><strong>Side pots</strong> are optional singles competitions. Adults win cash, and juniors win SMART scholarship money.</p>}
              <h3>Teams</h3>
              <p>Each team is one adult and one junior. One person enters both bowlers and pays for the team.</p>
              <p>Juniors agree to the USBC Rule 400 scholarship waiver at sign-up, then sign USBC&apos;s Consent Form before bowling. For a junior under 18, a parent or guardian also agrees to the youth waiver and signs the Consent Form.</p>
            </>
          )}
          {!doubles && t.kind === "adult" && !!t.allow_youth && (
            <>
              <h3>Youth bowlers</h3>
              <p>Bowlers under 18 on the first day of the event can enter. A parent or guardian reads and agrees to the youth waiver during registration.</p>
              <p>Youth bowlers agree to the USBC Rule 400 scholarship waiver when they enter, so any prize they win is paid into their SMART scholarship account instead of cash.</p>
            </>
          )}
          {t.kind === "youth" && t.jr_gold_spots && (
            <>
              <h3>Junior Gold</h3>
              <p>{t.jr_gold_spots}</p>
            </>
          )}
        </div>
        <div className="card">
          <h3>Entry</h3>
          <table>
            <tbody>
              <tr><th>Entry fee</th><td>{money(t.entry_fee_cents)} per {doubles ? "team" : "bowler"}</td></tr>
              {pots.length > 0 && <tr><th>Side pots</th><td>{pots.map((p) => <div key={p.name}>{p.name}: {money(p.cents)}</div>)}</td></tr>}
              <tr><th>Format</th><td>{t.format || `${t.games} games`}</td></tr>
              <tr><th>Divisions</th><td>{divisionsOf(t).join(", ")}</td></tr>
              {payOptions.length > 0 && <tr><th>Pay with</th><td>{payOptions.join(", ")}</td></tr>}
              {t.registration_closes && <tr><th>Registration closes</th><td>{dateLabel(t.registration_closes)}</td></tr>}
              {t.capacity ? <tr><th>{doubles ? "Team spots" : "Spots"}</th><td>{Math.max(t.capacity - taken, 0)} of {t.capacity} left</td></tr> : null}
            </tbody>
          </table>
          <div className="form-actions">
            {open ? (
              <Link className="btn gold block" href={user ? `/register/${t.slug}` : `/signup?next=/register/${t.slug}`}>
                {doubles ? "Register a team" : "Register a bowler"}
              </Link>
            ) : (
              <button className="btn block" disabled>
                {full ? "Tournament is full" : "Registration is closed"}
              </button>
            )}
          </div>
          {!user && open && (
            <p className="meta" style={{ marginTop: ".6rem" }}>
              Have an account? <Link href={`/login?next=/register/${t.slug}`}>Sign in</Link>
            </p>
          )}
        </div>
      </div>
      <MoneyTracker t={t} paid={stats.paid} received={stats.revenue - potMoney} youth={youthPaid} adults={paidRows.length - youthPaid} />
      {flyer && (
        <div className="card">
          <h3>Flyer</h3>
          <a href={flyer} target="_blank" rel="noreferrer">
            <img src={flyer} alt={`Flyer for ${t.name}. Opens full size.`} className="flyer" />
          </a>
        </div>
      )}
    </>
  );
}
