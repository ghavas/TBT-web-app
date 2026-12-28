import TestBanner from "@/components/TestBanner";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { registrationOpen, spotsTaken, tournamentBySlug, tournamentStats } from "@/lib/data";
import MoneyTracker from "@/components/MoneyTracker";
import { bowlsIn, dateLabel, dateRange, divisionsOf, money, seasonStartYearFor } from "@/lib/format";
import { all } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { flyerUrl } from "@/lib/flyer";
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
    all<{ date_of_birth: string }>("SELECT b.date_of_birth FROM entries e JOIN bowlers b ON b.id = e.bowler_id WHERE e.tournament_id = ? AND e.status = 'paid'", [t.id]),
  ]);
  const season = seasonStartYearFor(t.start_date);
  const youthPaid = paidRows.filter((r) => bowlsIn(r.date_of_birth, season).label === "Youth").length;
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
            <Link href={`/tournaments/${t.slug}/live`} className="btn small ghost">
              <span className="pulse" /> {t.video_url ? "Live scores and video" : "Live scores"}
            </Link>
          ) : null}
        </div>
      </div>
      <h1 style={{ marginTop: "0.6rem" }}>{t.name}</h1>
      {t.kind === "adult" && (
        <p className="meta">
          {t.allow_youth ? "Youth bowlers under 18 may enter with a parent or guardian waiver" : "Bowlers 18 and older"}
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
          {t.kind === "adult" && !!t.allow_youth && (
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
              <tr><th>Entry fee</th><td>{money(t.entry_fee_cents)} per bowler</td></tr>
              <tr><th>Format</th><td>{t.format || `${t.games} games`}</td></tr>
              <tr><th>Divisions</th><td>{divisionsOf(t).join(", ")}</td></tr>
              {payOptions.length > 0 && <tr><th>Pay with</th><td>{payOptions.join(", ")}</td></tr>}
              {t.registration_closes && <tr><th>Registration closes</th><td>{dateLabel(t.registration_closes)}</td></tr>}
              {t.capacity ? <tr><th>Spots</th><td>{Math.max(t.capacity - taken, 0)} of {t.capacity} left</td></tr> : null}
            </tbody>
          </table>
          <div className="form-actions">
            {open ? (
              <Link className="btn gold block" href={user ? `/register/${t.slug}` : `/signup?next=/register/${t.slug}`}>
                Register a bowler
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
      <MoneyTracker t={t} paid={stats.paid} received={stats.revenue} youth={youthPaid} adults={paidRows.length - youthPaid} />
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
