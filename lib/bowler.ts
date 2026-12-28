import { bowlsIn, bowlsInCutoffYear, dateLabel } from "./format.ts";

// Checks the Add/Edit bowler form. Youth bowlers give a birthday and USBC ID (their SMART scholarship money is
// tied to it). Adults give neither: no birthday is kept for them, so an empty date_of_birth means "Adult".
export type BowlerInput = {
  first_name: string; last_name: string; date_of_birth: string; category: "Boys" | "Girls";
  usbc_id: string | null; average: number; is_family: 0 | 1; is_senior: 0 | 1;
};

export function readBowlerForm(
  fd: FormData, savedBirthday = "", cutoff = bowlsInCutoffYear(),
): { error: string } | { bowler: BowlerInput; madeAdult: boolean } {
  const str = (k: string) => String(fd.get(k) ?? "").trim();
  const first_name = str("first_name"), last_name = str("last_name"), type = str("bowler_type");
  const aug1 = dateLabel(`${cutoff}-08-01`).replace(/^\w+, /, "");
  if (str("ask_family") && !["yes", "no"].includes(str("is_family"))) return { error: "Please say whether this bowler is part of your family." };
  if (!first_name || !last_name) return { error: "Please enter the bowler's first and last name." };
  if (type !== "youth" && type !== "adult") return { error: "Please choose Youth or Adult for this bowler." };

  const category = str("category");
  if (category !== "Boys" && category !== "Girls") return { error: type === "adult" ? "Please choose Male or Female for this bowler." : "Please choose boys or girls for this bowler." };
  const avg = str("average");
  if (!/^\d+$/.test(avg)) return { error: "Please enter the bowler's entering average." };
  if (Number(avg) > 300) return { error: "Average must be between 0 and 300." };
  const usbc = str("usbc_id");
  if (usbc && !/^[0-9A-Za-z-]{4,20}$/.test(usbc)) return { error: "That USBC ID doesn't look right." };

  let dob = "", senior = str("is_senior") === "on", madeAdult = false;
  if (type === "youth") {
    dob = str("date_of_birth");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(Date.parse(dob + "T12:00:00")) || dob > new Date().toISOString().slice(0, 10)) return { error: "Please enter the youth bowler's date of birth." };
    const g = bowlsIn(dob, cutoff);
    if (g.label !== "Youth") { dob = ""; senior = g.senior; madeAdult = true; }
    else {
      senior = false;
      if (!usbc) return { error: "Youth bowlers need a USBC ID, because any SMART scholarship money they win is tied to it." };
    }
  } else {
    // A bowler already on file as youth can't be switched to skip the youth waivers.
    if (savedBirthday && bowlsIn(savedBirthday, cutoff).label === "Youth") return { error: `The birthday on file makes ${first_name} a youth bowler. If it's wrong, choose Youth and correct the date.` };
    if (str("adult_confirm") !== "on") return { error: `Please confirm this bowler was over 18 on ${aug1}. Otherwise choose Youth.` };
  }
  return {
    bowler: { first_name, last_name, date_of_birth: dob, category, usbc_id: usbc || null, average: Number(avg), is_family: str("is_family") === "no" ? 0 : 1, is_senior: senior ? 1 : 0 },
    madeAdult,
  };
}

export const phoneOk = (v: string) => { const n = v.replace(/\D/g, "").length; return n >= 10 && n <= 15; };
export const PHONE_ERROR = "Please enter a phone number with area code. It's how the tournament director reaches you.";
