"use server";
import { redirect } from "next/navigation";
import { all, get, run } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { entriesById, markEntriesPaid, registrationOpen, spotsTaken, teamEntries, tournamentBySlug } from "@/lib/data";
import { PHONE_ERROR, phoneOk } from "@/lib/bowler";
import { ageOn, back, bowlsIn, DEFAULT_YOUTH_WAIVER, divisionsOf, money, seasonStartYearFor } from "@/lib/format";
import { fillStep, manualHoldDays, manualMethod, newPaymentCode } from "@/lib/manualpay";
import { sendEmail } from "@/lib/email";
import { feeShares, parsePots, potTotal, type Pot } from "@/lib/doubles";
import { demoPaymentsAllowed, siteUrl, stripeClient } from "@/lib/payments";
import type { Entry } from "@/lib/types";

export async function startCheckout(fd: FormData) {
  const user = await requireUser();
  const slug = String(fd.get("slug") ?? "");
  const here = `/register/${slug}`;
  const t = await tournamentBySlug(slug);
  if (!t || !registrationOpen(t)) redirect(back(`/tournaments/${slug}`, "Registration for this tournament is closed."));

  // Doubles: one adult and one junior, entered together.
  const adultId = Number(fd.get("adult")), juniorId = Number(fd.get("junior"));
  if (t.is_doubles && (!adultId || !juniorId)) redirect(back(here, "Choose both bowlers on the team: one adult and one junior."));
  const bowlerIds = t.is_doubles ? [adultId, juniorId] : fd.getAll("bowler").map(Number).filter(Boolean);
  if (bowlerIds.length === 0) redirect(back(here, "Choose at least one bowler."));
  if (fd.get("consent") !== "on") redirect(back(here, "Please check the box to give permission and accept the tournament rules."));
  // Accounts made before the phone number was required add it here.
  if (!user.phone?.trim()) {
    const phone = String(fd.get("contact_phone") ?? "").trim();
    if (!phoneOk(phone)) redirect(back(here, PHONE_ERROR));
    await run("UPDATE users SET phone = ? WHERE id = ?", [phone, user.id]);
  }
  const payWith = String(fd.get("pay_with") ?? "card");
  const manual = payWith === "card" ? undefined : manualMethod(payWith);
  const cardOk = !!stripeClient() || demoPaymentsAllowed();
  if ((payWith === "card" && !cardOk) || (payWith !== "card" && !manual)) redirect(back(here, "Choose how you'd like to pay."));

  const owned = await all<{ id: number; first_name: string; date_of_birth: string }>(
    `SELECT id, first_name, date_of_birth FROM bowlers WHERE user_id = ? AND id IN (${bowlerIds.map(() => "?").join(",")})`,
    [user.id, ...bowlerIds],
  );
  if (owned.length !== bowlerIds.length) redirect(back(here, "One of those bowlers isn't on your account."));

  // Adult events: bowlers under 18 on the first day need the parent or guardian waiver, if the event allows youth.
  const minors = t.kind === "adult" ? owned.filter((b) => ageOn(b.date_of_birth, t.start_date) < 18) : [];
  const waiverName = String(fd.get("waiver_name") ?? "").trim().replace(/\s+/g, " ");
  if (minors.length) {
    if (!t.allow_youth) redirect(back(here, `${minors[0].first_name} is under 18, and this event is for bowlers 18 and older.`));
    if (fd.get("waiver_agree") !== "on" || waiverName.length < 3) {
      redirect(back(here, `${minors.map((m) => m.first_name).join(" and ")} ${minors.length > 1 ? "are" : "is"} under 18. Please read the youth waiver, check the box and type your full name.`));
    }
  }
  const waiverText = t.youth_waiver || DEFAULT_YOUTH_WAIVER;

  // USBC Rule 400: youth bowlers in adult events agree to take any prize as a SMART scholarship.
  const season = seasonStartYearFor(t.start_date);
  const youth = t.kind === "adult" ? owned.filter((b) => bowlsIn(b.date_of_birth, season).label === "Youth") : [];
  if (t.is_doubles && (youth.length !== 1 || youth[0].id !== juniorId)) {
    redirect(back(here, "A team needs one adult and one junior. Check who you picked for each."));
  }
  const rule400Name = String(fd.get("rule400_name") ?? "").trim().replace(/\s+/g, " ");
  if (youth.length && (fd.get("rule400_agree") !== "on" || rule400Name.length < 3)) {
    redirect(back(here, `${youth.map((y) => y.first_name).join(" and ")} ${youth.length > 1 ? "are youth bowlers" : "is a youth bowler"}. Please agree to the Rule 400 scholarship waiver and type your full name.`));
  }
  const rule400At = new Date().toISOString();

  const divisions = divisionsOf(t);
  const existing = await all<Entry>(
    `SELECT * FROM entries WHERE tournament_id = ? AND bowler_id IN (${bowlerIds.map(() => "?").join(",")})`,
    [t.id, ...bowlerIds],
  );
  if (t.is_doubles) {
    const paid = existing.find((e) => e.status === "paid");
    if (paid) redirect(back(here, `${owned.find((b) => b.id === paid.bowler_id)?.first_name} is already registered and paid. Contact the tournament director to change a team.`));
  }
  const newOnes = bowlerIds.filter((id) => !existing.some((e) => e.bowler_id === id && (e.status === "paid" || e.status === "pending")));
  if (t.capacity && (await spotsTaken(t.id)) + (t.is_doubles ? Math.min(newOnes.length, 1) : newOnes.length) > t.capacity) {
    redirect(back(here, t.is_doubles ? "Sorry, there are no team spots left." : "Sorry, there aren't enough spots left for that many bowlers."));
  }

  // A doubles bowler owes half the team fee plus their own side pots, at today's prices.
  const teamRef = t.is_doubles ? crypto.randomUUID() : null;
  const shares = feeShares(t.entry_fee_cents);
  const allPots = t.is_doubles ? parsePots(t.side_pots).pots : [];
  const potsFor = (id: number): Pot[] => {
    const picked = fd.getAll(id === juniorId ? "pot_junior" : "pot_adult").map(String);
    return allPots.filter((p) => picked.includes(p.name));
  };
  const amountFor = (id: number) => (t.is_doubles ? (id === juniorId ? shares.junior : shares.adult) + potTotal(potsFor(id)) : t.entry_fee_cents);
  if (t.is_doubles) {
    // Someone who had an unpaid entry with a different partner leaves that team, so it can't stay behind half filled.
    for (const old of new Set(existing.filter((e) => e.status === "pending" && e.team_ref).map((e) => e.team_ref!))) {
      await run("UPDATE entries SET status = 'cancelled' WHERE team_ref = ? AND status = 'pending' AND bowler_id NOT IN (?, ?)", [old, adultId, juniorId]);
    }
  }

  const entryIds: number[] = [];
  for (const b of owned) {
    const division = String(fd.get(t.is_doubles ? "division" : `division_${b.id}`) ?? "");
    if (!divisions.includes(division)) redirect(back(here, `Choose a division for ${b.first_name}.`));
    const prior = existing.find((e) => e.bowler_id === b.id);
    if (prior?.status === "paid") continue;
    const isMinor = minors.some((m) => m.id === b.id);
    const isYouth = youth.some((y) => y.id === b.id);
    if (prior) {
      await run(
        `UPDATE entries SET division = ?, status = 'pending', amount_cents = ?, consent_at = datetime('now'),
           created_at = datetime('now'), stripe_session_id = NULL, payment_method = NULL, payment_ref = NULL, user_id = ? WHERE id = ?`,
        [division, amountFor(b.id), user.id, prior.id],
      );
      entryIds.push(prior.id);
      await run("UPDATE entries SET waiver_name = ?, waiver_at = ?, waiver_text = ? WHERE id = ?",
        [isMinor ? waiverName : null, isMinor ? new Date().toISOString() : null, isMinor ? waiverText : null, prior.id]);
      await run("UPDATE entries SET rule400_name = ?, rule400_at = ? WHERE id = ?",
        [isYouth ? rule400Name : null, isYouth ? rule400At : null, prior.id]);
    } else {
      const { lastId } = await run(
        `INSERT INTO entries (tournament_id, bowler_id, user_id, division, status, amount_cents, consent_at)
         VALUES (?, ?, ?, ?, 'pending', ?, datetime('now'))`,
        [t.id, b.id, user.id, division, amountFor(b.id)],
      );
      entryIds.push(lastId!);
      if (isMinor) {
        await run("UPDATE entries SET waiver_name = ?, waiver_at = ?, waiver_text = ? WHERE id = ?",
          [waiverName, new Date().toISOString(), waiverText, lastId!]);
      }
      if (isYouth) {
        await run("UPDATE entries SET rule400_name = ?, rule400_at = ? WHERE id = ?", [rule400Name, rule400At, lastId!]);
      }
    }
    if (teamRef) {
      const pots = potsFor(b.id);
      await run("UPDATE entries SET team_ref = ?, side_pots = ? WHERE id = ?", [teamRef, pots.length ? JSON.stringify(pots) : null, entryIds.at(-1)!]);
    }
  }
  if (entryIds.length === 0) redirect(back(here, "Those bowlers are already registered and paid.", "ok"));

  if (manual) {
    const code = newPaymentCode();
    for (const id of entryIds) {
      await run("UPDATE entries SET payment_method = ?, payment_ref = ? WHERE id = ?", [manual.id, code, id]);
    }
    const rows = await entriesById(entryIds);
    const amount = money(rows.reduce((sum, e) => sum + e.amount_cents, 0));
    const steps = manual.steps.map((st) => "- " + fillStep(st, { to: manual.sendTo, amount, code, name: manual.recipientName }));
    await sendEmail(
      user.email,
      `How to pay for ${t.name} with ${manual.label} (${code})`,
      `Hi ${user.first_name},\n\nThanks for registering ${rows.map((e) => e.bowler_first).join(" and ")} for ${t.name}.\n\n` +
        `To finish, pay ${amount} with ${manual.label}:\n${steps.join("\n")}\n\n` +
        `We hold your spot for ${manualHoldDays()} days. Your entry shows as paid once we match your payment.\n`,
    );
    const admins = (process.env.ADMIN_EMAILS || "").split(",").map((x) => x.trim()).filter(Boolean);
    for (const a of admins) {
      await sendEmail(
        a,
        `New ${manual.label} entry to watch for: ${code} (${amount})`,
        `${user.first_name} ${user.last_name} registered ${rows.map((e) => `${e.bowler_first} ${e.bowler_last} (${e.division})`).join(", ")} for ${t.name}.\n` +
          `They chose ${manual.label} and should send ${amount} with code ${code} in the note.\n` +
          `When it arrives, mark it paid on the tournament's entries page (search for ${code}).\n`,
      );
    }
    redirect(`/checkout/manual?code=${code}`);
  }

  const stripe = stripeClient();
  if (stripe) {
    const rows = await entriesById(entryIds);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      line_items: rows.map((e) => ({
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: e.amount_cents,
          product_data: { name: `${t.name} entry`, description: `${e.bowler_first} ${e.bowler_last} · ${e.division}` },
        },
      })),
      metadata: { tournament_id: String(t.id), entry_ids: entryIds.join(",") },
      payment_intent_data: { description: `${t.name}: ${rows.map((e) => `${e.bowler_first} ${e.bowler_last}`).join(", ")}` },
      success_url: `${siteUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl()}${here}?error=${encodeURIComponent("Payment was cancelled. Your bowlers aren't registered until you pay.")}`,
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
    });
    for (const id of entryIds) await run("UPDATE entries SET stripe_session_id = ? WHERE id = ?", [session.id, id]);
    redirect(session.url!);
  }
  if (demoPaymentsAllowed()) redirect(`/checkout/demo?ids=${entryIds.join(",")}`);
  redirect(back(here, "Online payment isn't set up yet. Please contact the tournament director."));
}

export async function demoPay(fd: FormData) {
  const user = await requireUser();
  if (!demoPaymentsAllowed()) redirect("/account");
  const ids = String(fd.get("ids") ?? "").split(",").map(Number).filter(Boolean);
  const mine = (await entriesById(ids)).filter((e) => e.user_id === user.id && e.status === "pending");
  await markEntriesPaid(mine.map((e) => e.id), "test");
  redirect(`/checkout/success?demo=${mine.map((e) => e.id).join(",")}`);
}

export async function cancelPending(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("id"));
  const e = await get<Entry>("SELECT * FROM entries WHERE id = ? AND user_id = ?", [id, user.id]);
  if (e?.status === "pending") {
    for (const m of await teamEntries(e)) await run("UPDATE entries SET status = 'cancelled' WHERE id = ? AND status = 'pending'", [m.id]);
  }
  redirect(String(fd.get("back") ?? "/account"));
}
