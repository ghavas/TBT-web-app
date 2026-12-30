"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { all, get, run } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { markEntriesPaid, teamEntries } from "@/lib/data";
import { back, slugify } from "@/lib/format";
import { parsePots } from "@/lib/doubles";
import { FLYER_MAX_BYTES, flyerType } from "@/lib/flyer";
import { stripeClient } from "@/lib/payments";
import { fullVideoLink, parseVideo } from "@/lib/video";
import type { Entry } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

// Dollars typed in a form as cents; blank is null, anything else that isn't a number is NaN.
function centsOrNull(fd: FormData, k: string) {
  const v = str(fd, k).replace(/[$,]/g, "");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}

function readTournament(fd: FormData, here: string) {
  const fee = Number(str(fd, "entry_fee").replace(/[$,]/g, ""));
  const t = {
    name: str(fd, "name"),
    start_date: str(fd, "start_date"),
    end_date: str(fd, "end_date") || null,
    center_name: str(fd, "center_name"),
    center_address: str(fd, "center_address") || null,
    description: str(fd, "description") || null,
    entry_fee_cents: Math.round(fee * 100),
    capacity: str(fd, "capacity") ? Number(str(fd, "capacity")) : null,
    divisions: str(fd, "divisions"),
    games: Number(str(fd, "games") || 6),
    status: str(fd, "status") || "draft",
    registration_closes: str(fd, "registration_closes") || null,
    jr_gold_spots: str(fd, "jr_gold_spots") || null,
    scholarship_info: str(fd, "scholarship_info") || null,
    live_scoring: fd.get("live_scoring") === "on" ? 1 : 0,
    format: str(fd, "format") || null,
    kind: str(fd, "kind") === "adult" ? "adult" : "youth",
    allow_youth: fd.get("allow_youth") === "on" ? 1 : 0,
    youth_waiver: str(fd, "youth_waiver") || null,
    is_test: fd.get("is_test") === "on" ? 1 : 0,
    show_money: fd.get("show_money") === "on" ? 1 : 0,
    lineage_per_game_cents: centsOrNull(fd, "lineage_per_game"),
    hosting_per_entry_cents: centsOrNull(fd, "hosting_per_entry"),
    added_money_cents: centsOrNull(fd, "added_money") ?? 0,
    added_money_note: str(fd, "added_money_note") || null,
    is_doubles: fd.get("is_doubles") === "on" ? 1 : 0,
    side_pots: str(fd, "side_pots").replace(/\r/g, "") || null,
  };
  if (t.is_doubles) { t.kind = "adult"; t.allow_youth = 1; } // a junior on every team
  const badPot = parsePots(t.side_pots).bad;
  if (badPot) redirect(back(here, `Write each side pot on its own line with its price, like "High game: $10". Check this one: ${badPot}`));
  for (const k of ["lineage_per_game_cents", "hosting_per_entry_cents", "added_money_cents"] as const) {
    if (Number.isNaN(t[k])) redirect(back(here, "Enter money amounts in dollars, like 25 or 150.50."));
  }
  if (!t.name) redirect(back(here, "Give the tournament a name."));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.start_date)) redirect(back(here, "Choose a start date."));
  if (!t.center_name) redirect(back(here, "Enter the bowling center."));
  if (!Number.isFinite(fee) || fee < 0) redirect(back(here, "Enter the entry fee in dollars, like 75."));
  if (!t.divisions) redirect(back(here, "List at least one division."));
  if (!["draft", "open", "closed", "completed"].includes(t.status)) t.status = "draft";
  if (!Number.isInteger(t.games) || t.games < 1 || t.games > 30) redirect(back(here, "Games must be between 1 and 30."));
  if (t.capacity !== null && (!Number.isInteger(t.capacity) || t.capacity < 1)) redirect(back(here, "Capacity must be a whole number."));
  return t;
}

// The uploaded flyer, or null when none was chosen.
async function readFlyer(fd: FormData, here: string) {
  const f = fd.get("flyer");
  if (!(f instanceof File) || f.size === 0) return null;
  if (f.size > FLYER_MAX_BYTES) redirect(back(here, "That flyer is too large. Use a picture under 3 MB."));
  const data = new Uint8Array(await f.arrayBuffer());
  const type = flyerType(data);
  if (!type) redirect(back(here, "The flyer needs to be a JPG, PNG or WebP picture."));
  return { data, type };
}

async function saveFlyer(id: number, flyer: Awaited<ReturnType<typeof readFlyer>>, remove: boolean) {
  if (flyer) {
    await run(
      `INSERT INTO flyers (tournament_id, content_type, data) VALUES (?, ?, ?)
       ON CONFLICT (tournament_id) DO UPDATE SET content_type = excluded.content_type, data = excluded.data`,
      [id, flyer.type, flyer.data],
    );
    await run("UPDATE tournaments SET flyer_version = ? WHERE id = ?", [Date.now().toString(36), id]);
  } else if (remove) {
    await run("UPDATE tournaments SET flyer_version = NULL WHERE id = ?", [id]);
    await run("DELETE FROM flyers WHERE tournament_id = ?", [id]);
  }
}

export async function saveTournament(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id") || 0);
  const here = id ? `/admin/tournaments/${id}/edit` : "/admin/tournaments/new";
  const t = readTournament(fd, here);
  const flyer = await readFlyer(fd, here);
  const cols = Object.keys(t) as (keyof typeof t)[];
  if (id) {
    await run(`UPDATE tournaments SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`, [...cols.map((c) => t[c]), id]);
    await saveFlyer(id, flyer, fd.get("remove_flyer") === "on");
    revalidatePath("/");
    redirect(`/admin/tournaments/${id}?ok=${encodeURIComponent("Tournament saved.")}`);
  }
  let slug = slugify(`${t.name} ${t.start_date.slice(0, 4)}`);
  if (await get("SELECT id FROM tournaments WHERE slug = ?", [slug])) slug = `${slug}-${Date.now().toString(36)}`;
  const { lastId } = await run(
    `INSERT INTO tournaments (slug, ${cols.join(", ")}) VALUES (?, ${cols.map(() => "?").join(", ")})`,
    [slug, ...cols.map((c) => t[c])],
  );
  await saveFlyer(lastId!, flyer, false);
  revalidatePath("/");
  redirect(`/admin/tournaments/${lastId}?ok=${encodeURIComponent("Tournament created.")}`);
}

// The live video shown on the Watch live page and beside the scores. A blank box takes it down.
export async function saveVideo(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const here = str(fd, "from") === "streams" ? "/admin/streams" : `/admin/tournaments/${id}`;
  const raw = str(fd, "video_url");
  if (!raw) {
    await run("UPDATE tournaments SET video_url = NULL WHERE id = ?", [id]);
    redirect(back(here, "Live video removed.", "ok"));
  }
  const parsed = parseVideo(raw);
  if (!parsed) redirect(back(here, "That doesn't look like a Facebook or YouTube video link. Copy the link from the video itself."));
  const video = await fullVideoLink(parsed);
  await run("UPDATE tournaments SET video_url = ? WHERE id = ?", [video.link, id]);
  redirect(back(here, video.player
    ? "Live video added. Anyone can watch it on the Watch live page now."
    : "Link saved as a Watch on Facebook button, because that link can't play on the page. To show the video itself, open it on Facebook in a web browser and copy the address from the top of the browser.", "ok"));
}

export async function setEntryStatus(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const action = str(fd, "action");
  const backTo = str(fd, "back") || "/admin";
  const e = await get<Entry>("SELECT * FROM entries WHERE id = ?", [id]);
  if (!e) redirect(backTo);
  // Doubles partners are paid, cancelled and refunded together.
  const team = await teamEntries(e);
  const what = team.length > 1 ? "Team" : "Entry";

  if (action === "paper_consent") {
    await run("INSERT INTO consent_forms (entry_id, method, signed_at) VALUES (?, 'paper', ?) ON CONFLICT (entry_id) DO NOTHING", [id, new Date().toISOString()]);
    redirect(back(backTo, "Paper consent form marked as received.", "ok"));
  }
  if (action === "venmo" || action === "cashapp" || action === "zelle") {
    // Mark every entry in the same order (same payment code) as paid.
    const ids = e.payment_ref
      ? (await all<{ id: number }>("SELECT id FROM entries WHERE payment_ref = ? AND status = 'pending'", [e.payment_ref])).map((r) => r.id)
      : team.map((m) => m.id);
    await markEntriesPaid(ids, action);
    redirect(back(backTo, `${ids.length === 1 ? "Entry" : `${ids.length} entries`} marked paid${e.payment_ref ? ` for code ${e.payment_ref}` : ""}.`, "ok"));
  }
  if (action === "cash" || action === "check" || action === "comp") {
    const due = team.filter((m) => m.status !== "paid" && m.status !== "refunded").map((m) => m.id);
    if (action === "comp") for (const m of due) await run("UPDATE entries SET amount_cents = 0 WHERE id = ?", [m]);
    await markEntriesPaid(due, action);
    redirect(back(backTo, `${what} marked paid.`, "ok"));
  }
  if (action === "cancel") {
    for (const m of team) await run("UPDATE entries SET status = 'cancelled' WHERE id = ? AND status != 'refunded'", [m.id]);
    redirect(back(backTo, `${what} cancelled. No money was refunded.`, "ok"));
  }
  if (action === "refund") {
    if (e.status !== "paid") redirect(back(backTo, "Only paid entries can be refunded."));
    if (e.payment_method === "card") {
      const stripe = stripeClient();
      if (!stripe || !e.stripe_payment_intent) redirect(back(backTo, "Stripe isn't connected, so refund this in your Stripe dashboard."));
      const total = team.filter((m) => m.status === "paid").reduce((s, m) => s + m.amount_cents, 0);
      await stripe.refunds.create({ payment_intent: e.stripe_payment_intent, amount: total });
    }
    for (const m of team) await run("UPDATE entries SET status = 'refunded' WHERE id = ? AND status = 'paid'", [m.id]);
    const how = e.payment_method === "venmo" ? "in Venmo" : e.payment_method === "cashapp" ? "in Cash App" : e.payment_method === "zelle" ? "with Zelle" : "by cash or check";
    redirect(back(backTo, e.payment_method === "card" ? "Refund sent to the card on Stripe." : `Marked refunded. Send the money back ${how} yourself.`, "ok"));
  }
  redirect(backTo);
}

export async function setScorekeeper(fd: FormData) {
  await requireAdmin();
  const email = str(fd, "email").toLowerCase();
  const makeKeeper = str(fd, "action") === "add";
  const user = await get<{ id: number; first_name: string }>("SELECT id, first_name FROM users WHERE email = ?", [email]);
  if (!user) redirect(back("/admin/staff", "No account uses that email yet. Ask them to create an account first, then add them here."));
  await run("UPDATE users SET role = ? WHERE id = ?", [makeKeeper ? "scorekeeper" : "member", user.id]);
  redirect(back("/admin/staff", makeKeeper ? `${user.first_name} can now enter scores.` : `${user.first_name} is no longer a scorekeeper.`, "ok"));
}

export async function saveAssignments(fd: FormData) {
  await requireAdmin();
  const backTo = str(fd, "back") || "/admin";
  for (const [k, v] of fd.entries()) {
    const m = /^(squad|lane|note)_(\d+)$/.exec(k);
    if (!m) continue;
    const col = m[1] === "note" ? "admin_note" : m[1];
    await run(`UPDATE entries SET ${col} = ? WHERE id = ?`, [String(v).trim() || null, Number(m[2])]);
  }
  redirect(back(backTo, "Squads and lanes saved.", "ok"));
}

// Outside tournaments (links to other events in PA, NJ and DE).
export async function saveExternalEvent(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id") || 0);
  const here = "/admin/external" + (id ? `?edit=${id}` : "");
  const name = str(fd, "name");
  const state = str(fd, "state").toUpperCase();
  const start = str(fd, "start_date");
  const end = str(fd, "end_date") || null;
  let url = str(fd, "url");
  if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
  if (!name) redirect(back(here, "Give the event a name."));
  if (!["PA", "NJ", "DE"].includes(state)) redirect(back(here, "Choose PA, NJ or DE."));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) redirect(back(here, "Choose the start date."));
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
  } catch {
    redirect(back(here, "Enter the event's web address, like https://example.com/event."));
  }
  const vals = [name, state, str(fd, "city") || null, str(fd, "center_name") || null, start, end, url, str(fd, "notes") || null];
  if (id) {
    await run("UPDATE external_events SET name=?, state=?, city=?, center_name=?, start_date=?, end_date=?, url=?, notes=? WHERE id=?", [...vals, id]);
  } else {
    await run("INSERT INTO external_events (name, state, city, center_name, start_date, end_date, url, notes) VALUES (?,?,?,?,?,?,?,?)", vals);
  }
  revalidatePath("/other-tournaments");
  redirect(back("/admin/external", id ? "Event updated." : "Event added.", "ok"));
}

export async function deleteExternalEvent(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM external_events WHERE id = ?", [Number(fd.get("id"))]);
  redirect(back("/admin/external", "Event removed.", "ok"));
}

// A bowler added by someone outside their family shows as Not registered until the director has spoken with the family.
export async function setBowlerFamily(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("bowler_id"));
  const value = String(fd.get("is_family")) === "1" ? 1 : 0;
  const asked = String(fd.get("back") || "");
  const here = asked.startsWith("/admin/accounts") ? asked : "/admin/accounts";
  if (!Number.isInteger(id)) redirect(here);
  await run("UPDATE bowlers SET is_family = ? WHERE id = ?", [value, id]);
  revalidatePath("/admin/accounts");
  redirect(back(here, value ? "Marked as registered with their family." : "Marked as Not registered.", "ok"));
}
