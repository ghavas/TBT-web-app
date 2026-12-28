export function money(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function dateLabel(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

export function dateRange(start: string, end?: string | null) {
  if (!end || end === start) return dateLabel(start);
  return `${dateLabel(start)} to ${dateLabel(end)}`;
}

// USBC youth age is based on age as of August 1 (the start of the bowling season).
export function ageOnAugustFirst(dob: string, seasonStartYear: number) {
  const birth = new Date(dob + "T12:00:00");
  const ref = new Date(`${seasonStartYear}-08-01T12:00:00`);
  let age = ref.getFullYear() - birth.getFullYear();
  const m = ref.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < birth.getDate())) age--;
  return age;
}

export function seasonStartYearFor(dateIso: string) {
  const d = new Date(dateIso + "T12:00:00");
  return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
}

export function divisionsOf(t: { divisions: string }) {
  return t.divisions
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

// Boys or Girls for youth bowlers, Male or Female for adults.
export function genderLabel(b: { date_of_birth: string; category: string }) {
  if (bowlsIn(b.date_of_birth).label === "Youth") return b.category;
  return b.category === "Boys" ? "Male" : b.category === "Girls" ? "Female" : b.category;
}

export function publicName(first: string, last: string) {
  return `${first} ${last.charAt(0)}.`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function back(path: string, msg: string, kind: "error" | "ok" = "error") {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}${kind}=${encodeURIComponent(msg)}`;
}

// Jr Gold style suggestion: the youngest "U" division the bowler qualifies for, matching Boys/Girls.
export function suggestDivision(divisions: string[], age: number, category: string) {
  const split = divisions.some((d) => /boys|girls/i.test(d));
  const fits = (d: string) => !split || d.toLowerCase().includes(category.toLowerCase());
  const matches = divisions
    .map((d) => ({ d, n: Number(/U(\d+)/i.exec(d)?.[1] ?? NaN) }))
    .filter((x) => fits(x.d) && !Number.isNaN(x.n) && age < x.n)
    .sort((a, b) => a.n - b.n);
  return matches[0]?.d ?? divisions.find(fits) ?? divisions[0];
}

// Age on a given day (used for adult events, where "under 18" means on the first day of the tournament).
export function ageOn(dob: string, dayIso: string) {
  const birth = new Date(dob + "T12:00:00");
  const ref = new Date(dayIso.slice(0, 10) + "T12:00:00");
  let age = ref.getFullYear() - birth.getFullYear();
  const m = ref.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < birth.getDate())) age--;
  return age;
}

// Draft wording for the director (and ideally a lawyer) to review before use.
// Shown when a USBC youth bowler enters an adult event. Based on USBC Youth Rule 400 and its Consent Form.
export const RULE_400_TEXT = `USBC Youth Rule 400 scholarship waiver

Under USBC Youth Rule 400, a youth bowler may bowl in an adult singles event that offers prizes above USBC's limits only if, before bowling, they sign USBC's Consent Form and the tournament awards their prize as a scholarship.

By agreeing, for each youth bowler checked above:
- Any prize money they win in this event will be paid into their USBC SMART scholarship account instead of cash.
- We have read USBC Rule 400 and understand that accepting a prize that breaks it can lead to loss of USBC youth membership, and that bowling in this event may affect high school or college sports eligibility.
- For a bowler under 18, a parent, guardian or an adult we choose will be with them at all times during the event.
- We will sign USBC's official Consent Form before the bowler bowls. You can sign it on your phone right after registering.`;

// The same waiver for adult/junior doubles, where only the side pots (singles) pay adults in cash.
export const RULE_400_DOUBLES_TEXT = `USBC Youth Rule 400 scholarship waiver: adult/junior doubles

The doubles event pays no cash to anyone. Side pots are singles competitions that pay adults in cash. Under USBC Youth Rule 400, a youth bowler may enter a singles competition with cash prizes only if, before bowling, they sign USBC's Consent Form and their prize is awarded as a scholarship.

By agreeing, for the junior bowler on this team:
- Anything they win, in the doubles or in a side pot, will be paid into their USBC SMART scholarship account instead of cash.
- We have read USBC Rule 400 and understand that accepting a prize that breaks it can lead to loss of USBC youth membership, and that bowling in this event may affect high school or college sports eligibility.
- For a bowler under 18, a parent, guardian or an adult we choose will be with them at all times during the event.
- We will sign USBC's official Consent Form before the bowler bowls. You can sign it on your phone right after registering.`;

export const DEFAULT_YOUTH_WAIVER = `Parent or guardian consent and release (draft, please review before use)

I am the parent or legal guardian of the bowler named in this registration, who is under 18. I give permission for them to take part in this adult tournament, including bowling alongside and against adults.

I understand that bowling carries some risk of injury, and I accept that risk on the bowler's behalf. I agree that the bowler will follow the tournament rules, the bowling center's rules and the directions of tournament staff.

If the bowler needs urgent medical care and I can't be reached, I allow tournament staff to arrange it.

To the extent the law allows, I release the tournament director, staff and the bowling center from claims arising from the bowler's ordinary participation, except those caused by gross negligence or willful misconduct.

I understand that prize money in an adult event may affect a youth bowler's USBC youth eligibility, and that checking this is my responsibility.`;

// "Bowls in" group, set by age on August 1 at the start of the current bowling season (Aug 1, 2026 for the 2026-27 season):
// 18 or under is Youth, over 18 is Adult, and over 50 is Adult with an asterisk for Senior.
export function bowlsInCutoffYear(today = new Date().toISOString().slice(0, 10)) {
  return seasonStartYearFor(today);
}

// No birthday is kept for bowlers signed up as adults, so an empty one means Adult, and Senior is what they told us.
export function bowlsIn(dob: string, cutoffYear = bowlsInCutoffYear(), saidSenior: number | null = 0): { label: string; senior: boolean; age: number | null } {
  if (!dob) return { label: saidSenior ? "Adult*" : "Adult", senior: !!saidSenior, age: null };
  const age = ageOnAugustFirst(dob, cutoffYear);
  if (age <= 18) return { label: "Youth", senior: false, age };
  return { label: age > 50 ? "Adult*" : "Adult", senior: age > 50, age };
}
