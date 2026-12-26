// Fills the database with sample tournaments, families and scores so you can try the app.
// Run: npm run seed   (uses DATABASE_URL, or local.db by default)
import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";
import { SCHEMA } from "../lib/schema.ts";

if (process.env.NODE_ENV === "production" && process.env.ALLOW_SEED !== "1") {
  console.error("Refusing to add demo data in production. Set ALLOW_SEED=1 if you really mean it.");
  process.exit(1);
}

const db = createClient({ url: process.env.DATABASE_URL || "file:local.db", authToken: process.env.DATABASE_AUTH_TOKEN });
await db.executeMultiple(SCHEMA);
for (const t of ["games", "entries", "bowlers", "tournaments", "password_resets", "users"]) await db.execute(`DELETE FROM ${t}`);
await db.execute("DELETE FROM sqlite_sequence").catch(() => {});

const ins = async (sql, args) => Number((await db.execute({ sql, args })).lastInsertRowid);
const pw = await bcrypt.hash("demo-password", 10);

const director = await ins("INSERT INTO users (email, password_hash, first_name, last_name, phone) VALUES (?,?,?,?,?)",
  ["director@example.com", pw, "Greg", "Director", "555-0100"]);
void director;
await ins("INSERT INTO users (email, password_hash, first_name, last_name, phone, role) VALUES (?,?,?,?,?,?)", ["keeper@example.com", pw, "Sam", "Scorer", "555-0133", "scorekeeper"]);

const families = [
  ["Dana", "Lopez", "dana@example.com", [["Mia", "Lopez", "2011-03-14", "Girls", 182, 2029], ["Leo", "Lopez", "2014-09-02", "Boys", 141, 2032]]],
  ["Chris", "Nguyen", "chris@example.com", [["Ethan", "Nguyen", "2009-06-21", "Boys", 205, 2027]]],
  ["Pat", "Okafor", "pat@example.com", [["Ava", "Okafor", "2010-11-30", "Girls", 196, 2028]]],
  ["Sam", "Reed", "sam@example.com", [["Noah", "Reed", "2008-01-09", "Boys", 214, 2026], ["Lily", "Reed", "2012-05-17", "Girls", 158, 2030]]],
  ["Jordan", "Kim", "jordan@example.com", [["Owen", "Kim", "2009-02-26", "Boys", 199, 2027]]],
  ["Taylor", "Brooks", "taylor@example.com", [["Grace", "Brooks", "2011-08-08", "Girls", 175, 2029]]],
];
const more = [
  ["Riley", "Grant", [["Max", "Grant", "2015-02-11", "Boys", 128, 2033], ["Zoe", "Grant", "2015-02-11", "Girls", 119, 2033]]],
  ["Morgan", "Diaz", [["Caleb", "Diaz", "2014-12-03", "Boys", 152, 2032]]],
  ["Casey", "Park", [["Ella", "Park", "2014-06-19", "Girls", 133, 2032], ["Jack", "Park", "2012-10-22", "Boys", 171, 2030]]],
  ["Avery", "Stone", [["Ruby", "Stone", "2012-03-05", "Girls", 164, 2030]]],
  ["Drew", "Patel", [["Aarav", "Patel", "2011-12-14", "Boys", 188, 2029]]],
  ["Quinn", "Foster", [["Hailey", "Foster", "2009-09-27", "Girls", 201, 2027], ["Lucas", "Foster", "2008-04-30", "Boys", 219, 2026]]],
  ["Jamie", "Wells", [["Sofia", "Wells", "2008-07-12", "Girls", 207, 2026]]],
  ["Robin", "Hayes", [["Mason", "Hayes", "2007-03-18", "Boys", 222, 2025], ["Chloe", "Hayes", "2007-11-02", "Girls", 198, 2025]]],
];
for (const [f, l, kids] of more) families.push([f, l, `${f.toLowerCase()}@example.com`, kids]);
const bowlers = [];
for (const [f, l, email, kids] of families) {
  const uid = await ins("INSERT INTO users (email, password_hash, first_name, last_name, phone) VALUES (?,?,?,?,?)", [email, pw, f, l, "555-0111"]);
  for (const [bf, bl, dob, cat, avg, grad] of kids) {
    const id = await ins("INSERT INTO bowlers (user_id, first_name, last_name, date_of_birth, category, average, graduation_year, usbc_id) VALUES (?,?,?,?,?,?,?,?)",
      [uid, bf, bl, dob, cat, avg, grad, `${1000 + bowlers.length}-${20000 + bowlers.length * 37}`]);
    bowlers.push({ id, uid, dob, cat, avg });
  }
}

const divisions = "U12 Boys, U12 Girls, U15 Boys, U15 Girls, U18 Boys, U18 Girls, U20 Boys, U20 Girls";
const ageOnly = "U12, U15, U18, U20";
const T = async (slug, name, start, end, center, addr, fee, cap, status, closes, gold, schol, desc, games = 6, format = null, divs = divisions, kind = "youth") =>
  ins(`INSERT INTO tournaments (slug, name, start_date, end_date, center_name, center_address, entry_fee_cents, capacity, divisions, games, status, registration_closes, jr_gold_spots, scholarship_info, description, live_scoring, format, kind, allow_youth)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,1)`,
    [slug, name, start, end, center, addr, fee, cap, divs, games, status, closes, gold, schol, desc, format, kind]);

const live = await T("winter-jr-gold-qualifier-2026", "Winter Jr Gold Qualifier", "2026-12-27", "2026-12-28", "Sunset Lanes", "Springfield, IL",
  8500, 96, "closed", "2026-12-20T23:59", "1 in 8 entries in each division earns a spot at the 2027 Junior Gold Championships in Indianapolis.",
  "Scholarship awards for the top 1 in 4 in each division.", "Check-in opens 8:00 AM. Squad A starts 9:00 AM, Squad B 1:30 PM.\nSix games across three pairs of lanes. Dress code applies.", 6,
  "6 games scratch, Junior Gold age divisions, boys and girls separate");
const spring = await T("spring-scholarship-classic-2027", "Spring Scholarship Classic", "2027-03-13", null, "Riverbend Bowl", "St. Louis, MO",
  7500, 120, "open", "2027-03-06T23:59", "Top 10% in each division earn a Junior Gold spot.",
  "$5,000 in scholarships awarded across all divisions.", "One-day event. Squad times are posted a week before.\nRefunds are available until registration closes.", 6,
  "6 games scratch, age divisions, boys and girls separate");
await T("summer-tune-up-2027", "Summer Tune-Up", "2027-06-05", "2027-06-06", "Gateway Lanes", "Memphis, TN",
  6000, 80, "open", "2027-05-29T23:59", null, "Scholarship awards for the top 1 in 5.", "A last tune-up before Junior Gold week.", 8,
  "8 games scratch, age divisions with boys and girls bowling together", ageOnly);

const adultT = await T("winter-adult-singles-2027", "Winter Adult Singles Classic", "2027-01-23", null, "Sunset Lanes", "Springfield, IL",
  6500, 64, "open", "2027-01-16T23:59", null, null, "Four games of singles, then the top eight bowl a stepladder final.\nPrize fund paid on 1 in 5 entries.", 4,
  "Singles, 4 games scratch, then a top-8 stepladder", "Open, Women", "adult");
const adultFolks = [["Marcus", "Bell", "1988-05-02", "Boys", 212], ["Tina", "Cruz", "1992-09-14", "Girls", 198], ["Ray", "Ortiz", "1979-01-30", "Boys", 205]];
for (const [f, l, dob, cat, avg] of adultFolks) {
  const uid = await ins("INSERT INTO users (email, password_hash, first_name, last_name, phone) VALUES (?,?,?,?,?)", [`${f.toLowerCase()}@example.com`, pw, f, l, "555-0122"]);
  const bid = await ins("INSERT INTO bowlers (user_id, first_name, last_name, date_of_birth, category, average) VALUES (?,?,?,?,?,?)", [uid, f, l, dob, cat, avg]);
  await db.execute({ sql: `INSERT INTO entries (tournament_id, bowler_id, user_id, division, status, amount_cents, payment_method, payment_ref, paid_at, consent_at)
    VALUES (?,?,?,?, 'paid', 6500, 'venmo', ?, datetime('now'), datetime('now'))`, args: [adultT, bid, uid, cat === "Girls" ? "Women" : "Open", `TBT-A${f[0]}${l[0]}2X`] });
}

const age = (dob, ref = "2026-08-01") => { const b = new Date(dob), r = new Date(ref); let a = r.getFullYear() - b.getFullYear(); if (r < new Date(r.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const div = (b) => { const a = age(b.dob); const n = [12, 15, 18, 20].find((n) => a < n) ?? 20; return `U${n} ${b.cat}`; };

// Winter qualifier: everyone paid, with lanes, and scores in progress.
let lane = 11;
for (const [i, b] of bowlers.entries()) {
  const eid = await ins(`INSERT INTO entries (tournament_id, bowler_id, user_id, division, status, amount_cents, payment_method, paid_at, consent_at, squad, lane)
    VALUES (?,?,?,?, 'paid', 8500, ?, datetime('now','-10 days'), datetime('now','-10 days'), ?, ?)`,
    [live, b.id, b.uid, div(b), ["venmo", "cashapp", "zelle", "check"][i % 4], i % 2 ? "Squad B" : "Squad A", String(lane++)]);
  const games = 2 + (i % 2);
  for (let g = 1; g <= games; g++) {
    const score = Math.max(110, Math.min(279, b.avg + ((i * 13 + g * 29) % 41) - 20));
    await db.execute({ sql: "INSERT INTO games (entry_id, game_number, rolls, score, complete) VALUES (?,?,NULL,?,1)", args: [eid, g, score] });
  }
}

// Spring classic: a few paid, one waiting on a Zelle payment.
for (const [i, b] of bowlers.slice(0, 5).entries()) {
  const waiting = i === 4;
  await db.execute({ sql: `INSERT INTO entries (tournament_id, bowler_id, user_id, division, status, amount_cents, payment_method, payment_ref, paid_at, consent_at)
    VALUES (?,?,?,?,?,7500,?,?,?,datetime('now'))`,
    args: [spring, b.id, b.uid, div(b), waiting ? "pending" : "paid", waiting ? "zelle" : ["venmo", "cashapp", "zelle", "venmo"][i], waiting ? "TBT-7K3QX" : `TBT-P${"ABCD"[i]}Q${i + 2}X`, waiting ? null : new Date().toISOString()] });
}

console.log("Demo data ready.");
console.log("Director sign-in: director@example.com / demo-password (put this email in ADMIN_EMAILS)");
console.log("Family sign-in:   dana@example.com / demo-password");
console.log("Scorekeeper:      keeper@example.com / demo-password");
