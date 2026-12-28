import TestBanner from "@/components/TestBanner";
import Link from "next/link";
import { notFound } from "next/navigation";
import Flash from "@/components/Flash";
import StatusBadge from "@/components/StatusBadge";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { bowlersFor, registrationOpen, tournamentBySlug } from "@/lib/data";
import { ageOn, ageOnAugustFirst, bowlsIn, dateRange, DEFAULT_YOUTH_WAIVER, divisionsOf, money, RULE_400_DOUBLES_TEXT, RULE_400_TEXT, seasonStartYearFor, suggestDivision, genderLabel } from "@/lib/format";
import type { Entry } from "@/lib/types";
import DoublesPicker, { type Choice } from "@/components/DoublesPicker";
import { entryPots, parsePots } from "@/lib/doubles";
import { startCheckout } from "@/app/actions/checkout";
import { demoPaymentsAllowed, stripeClient } from "@/lib/payments";
import { manualHoldDays, manualMethods } from "@/lib/manualpay";

export const metadata = { title: "Register" };
export const dynamic = "force-dynamic";

export default async function Register({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const user = await requireUser(`/register/${slug}`);
  const t = await tournamentBySlug(slug);
  if (!t || t.status === "draft") notFound();
  const bowlers = await bowlersFor(user.id);
  const entries = await all<Entry>("SELECT * FROM entries WHERE tournament_id = ? AND user_id = ?", [t.id, user.id]);
  const divisions = divisionsOf(t);
  const season = seasonStartYearFor(t.start_date);
  const open = registrationOpen(t);
  const adult = t.kind === "adult";
  const minorIds = adult ? bowlers.filter((b) => ageOn(b.date_of_birth, t.start_date) < 18).map((b) => b.id) : [];
  // Youth bowlers (18 or under on Aug 1 of the event's season) entering an adult event take prizes as SMART scholarship.
  const youthIds = adult ? bowlers.filter((b) => bowlsIn(b.date_of_birth, season).label === "Youth").map((b) => b.id) : [];
  const doubles = !!t.is_doubles;
  // Doubles: the adults and juniors on this account, and what was picked before if the team isn't paid yet.
  const side = (junior: boolean) => {
    const list = bowlers.filter((b) => youthIds.includes(b.id) === junior);
    const pending = entries.find((e) => e.status === "pending" && list.some((b) => b.id === e.bowler_id));
    const choices: Choice[] = list.map((b) => {
      const paid = entries.some((e) => e.bowler_id === b.id && e.status === "paid");
      return { id: b.id, name: `${b.first_name} ${b.last_name}`, note: paid ? "already registered" : junior ? `age ${ageOn(b.date_of_birth, t.start_date)}` : "", disabled: paid || !open };
    });
    return { choices, picked: pending?.bowler_id ?? null, pots: entryPots(pending?.side_pots).map((p) => p.name) };
  };
  const cardOk = !!stripeClient() || demoPaymentsAllowed();
  const manual = manualMethods();
  const choices = [
    ...(cardOk ? [{ id: "card", label: "Card", hint: "Pay now on Stripe's secure page. Your entry is confirmed right away." }] : []),
    ...manual.map((m) => ({ id: m.id, label: m.label, hint: `Send to ${m.sendTo} with your payment code in the note. Your spot is held for ${manualHoldDays()} days, and your entry shows as paid once the director matches it.` })),
  ];

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <TestBanner on={t.is_test} pay />
      <p className="meta"><Link href={`/tournaments/${t.slug}`}>← {t.name}</Link></p>
      <h1 style={{ textAlign: "center" }}>Register for {t.name}</h1>
      <p className="meta" style={{ textAlign: "center" }}>{dateRange(t.start_date, t.end_date)} · {t.center_name} · {money(t.entry_fee_cents)} per {doubles ? "team" : "bowler"}</p>
      <Flash searchParams={searchParams} />

      {!open && <div className="alert info">Registration for this tournament is closed.</div>}

      {bowlers.length === 0 ? (
        <div className="card">
          <p>{doubles ? "First, add both bowlers on the team: the adult and the junior." : "First, add the bowler you're registering."}</p>
          <Link className="btn" href={`/account/bowlers/new?next=/register/${t.slug}`}>Add a bowler</Link>
        </div>
      ) : (
        <form action={startCheckout} className="card">
          <input type="hidden" name="slug" value={t.slug} />
          <h3>{doubles ? "Who's on the team?" : "Who's bowling?"}</h3>
          {doubles && (
            <>
              <p className="hint">One person enters both bowlers. If your partner isn&apos;t on your account yet, add them first.</p>
              <DoublesPicker adult={side(false)} junior={side(true)} pots={parsePots(t.side_pots).pots} teamFee={t.entry_fee_cents} addHref={`/account/bowlers/new?next=/register/${t.slug}`} />
              {divisions.length > 1 ? (
                <>
                  <label htmlFor="division">Division</label>
                  <select id="division" name="division" defaultValue={entries.find((e) => e.status === "pending")?.division ?? divisions[0]}>
                    {divisions.map((d) => <option key={d}>{d}</option>)}
                  </select>
                </>
              ) : <input type="hidden" name="division" value={divisions[0]} />}
            </>
          )}
          {!doubles && bowlers.map((b) => {
            const e = entries.find((x) => x.bowler_id === b.id);
            const age = b.date_of_birth ? ageOnAugustFirst(b.date_of_birth, season) : 99; // no birthday is kept for adults
            const paid = e?.status === "paid";
            const minor = minorIds.includes(b.id);
            const blocked = minor && !t.allow_youth;
            const suggested = e?.division ?? suggestDivision(divisions, age, b.category);
            return (
              <div key={b.id} className="card" style={{ background: "var(--card-2)" }}>
                <div className="spread">
                  <label className="inline" style={{ margin: 0 }}>
                    <input type="checkbox" name="bowler" value={b.id} defaultChecked={e?.status === "pending"} disabled={paid || !open || blocked} />
                    <span>
                      <strong>{b.first_name} {b.last_name}</strong>
                      <span className="meta">
                        {adult
                          ? ` · ${b.date_of_birth ? `age ${ageOn(b.date_of_birth, t.start_date)} on the first day` : `${bowlsIn(b.date_of_birth, season, b.is_senior).label}, ${genderLabel(b)}`}${minor ? (blocked ? " · this event is 18 and older" : " · needs the youth waiver") : ""}${youthIds.includes(b.id) && !blocked ? " · Rule 400 scholarship waiver" : ""}`
                          : b.date_of_birth ? ` · ${b.category}, age ${age} on Aug 1, ${season}` : ` · Adult, ${genderLabel(b)}`}
                        {b.average ? ` · ${b.average} avg` : ""}
                      </span>
                    </span>
                  </label>
                  {e && e.status !== "cancelled" && <StatusBadge status={e.status} />}
                </div>
                {!paid && !blocked && (
                  <>
                    <label htmlFor={`division_${b.id}`}>Division</label>
                    <select id={`division_${b.id}`} name={`division_${b.id}`} defaultValue={suggested}>
                      {divisions.map((d) => <option key={d}>{d}</option>)}
                    </select>
                  </>
                )}
              </div>
            );
          })}
          {!doubles && <p><Link href={`/account/bowlers/new?next=/register/${t.slug}`}>+ Add another bowler</Link></p>}
          {adult && !!t.allow_youth && minorIds.length > 0 && (
            <div className="card" style={{ background: "var(--card-2)" }}>
              <h3>Youth waiver</h3>
              <p className="hint">Only needed if you're registering a bowler under 18. {doubles ? "The junior's own parent or legal guardian completes it, even if someone else is entering the team." : "A parent or legal guardian completes it."}</p>
              <div style={{ whiteSpace: "pre-wrap", maxHeight: 220, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 9, padding: ".75rem", fontSize: ".9rem" }}>
                {t.youth_waiver || DEFAULT_YOUTH_WAIVER}
              </div>
              <label className="inline">
                <input type="checkbox" name="waiver_agree" />
                <span>{doubles ? "I'm the parent or legal guardian of the junior on this team, and I agree to this waiver for them." : "I'm the parent or legal guardian of each bowler under 18 that I've checked, and I agree to this waiver for them."}</span>
              </label>
              <label htmlFor="waiver_name">Parent or guardian's full name, typed as your signature</label>
              <input id="waiver_name" name="waiver_name" autoComplete="name" />
            </div>
          )}
          {adult && youthIds.some((id) => !(minorIds.includes(id) && !t.allow_youth)) && (
            <div className="card" style={{ background: "var(--card-2)" }}>
              <h3>USBC Rule 400 scholarship waiver</h3>
              <p className="hint">Needed for {doubles ? "the junior on the team" : "each youth bowler you're entering"}, so any prize goes to their SMART scholarship and they keep their youth eligibility.</p>
              <div style={{ whiteSpace: "pre-wrap", maxHeight: 240, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 9, padding: ".75rem", fontSize: ".9rem" }}>
                {doubles ? RULE_400_DOUBLES_TEXT : RULE_400_TEXT}
              </div>
              <label className="inline">
                <input type="checkbox" name="rule400_agree" />
                <span>I agree to the Rule 400 scholarship waiver for {doubles ? "the junior on this team" : "each youth bowler I've checked"}.</span>
              </label>
              <label htmlFor="rule400_name">Full name of the parent or guardian (or the bowler, if 18), typed as your signature</label>
              <input id="rule400_name" name="rule400_name" autoComplete="name" />
            </div>
          )}
          {!user.phone?.trim() && (
            <>
              <label htmlFor="contact_phone">Your mobile phone <span className="hint">(how the tournament director reaches you)</span></label>
              <input id="contact_phone" name="contact_phone" type="tel" autoComplete="tel" required />
            </>
          )}
          <h3 style={{ marginTop: "1rem" }}>How would you like to pay?</h3>
          {choices.length === 0 && <div className="alert info">Online payment isn't set up yet. Please contact the tournament director.</div>}
          {choices.map((c, i) => (
            <label key={c.id} className="inline card" style={{ margin: "0 0 .5rem", cursor: "pointer" }}>
              <input type="radio" name="pay_with" value={c.id} defaultChecked={i === 0} required />
              <span><strong>{c.label}</strong><br /><span className="hint">{c.hint}</span></span>
            </label>
          ))}
          <div className="alert info" style={{ margin: "1rem 0 0" }}>
            <strong>Live video notice for bowlers and parents:</strong> This event may be streamed live on Facebook and shown on this
            website, where anyone can watch. Bowlers, including those under 18, may be seen or heard, and the video may stay
            online afterward. If you have questions or concerns, contact the tournament director before the event.
          </div>
          <label className="inline">
            <input type="checkbox" name="consent" required />
            <span>
              {doubles
                ? "I agree to the tournament rules and refund policy for both bowlers on this team."
                : adult
                ? "I agree to the tournament rules and refund policy for each bowler I've checked."
                : "I'm the parent or legal guardian of each bowler under 18 I've checked. I give permission for them to compete, and I agree to the tournament rules and refund policy."}
            </span>
          </label>
          <p className="hint">This tournament&apos;s entry list shows each bowler&apos;s name, division, squad and payment status. Signed-in visitors see full names; everyone else sees first name and last initial.</p>
          <div className="form-actions">
            <button className="btn gold block" type="submit" disabled={!open || choices.length === 0}>Continue to payment</button>
          </div>
          <p className="hint" style={{ marginTop: ".6rem" }}>
            Card payments happen on Stripe's secure page. Card details never touch this site.
          </p>
        </form>
      )}
    </div>
  );
}
