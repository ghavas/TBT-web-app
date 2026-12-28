"use server";
import { redirect } from "next/navigation";
import { adminEmails, requireUser } from "@/lib/auth";
import { filledConsentForm } from "@/lib/consent";
import { CONSENT_FORM_PDF } from "@/lib/consentform-data";
import { consentEntry, consentNeeded } from "@/lib/consentdata";
import { run } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { ageOn, back, dateRange } from "@/lib/format";
import { siteUrl } from "@/lib/payments";
import { parseStrokes } from "@/lib/strokes";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim().replace(/\s+/g, " ");

export async function signConsent(fd: FormData) {
  const user = await requireUser("/account");
  const id = Number(fd.get("id"));
  const here = `/consent/${id}`;
  const e = await consentEntry(id);
  if (!e || e.user_id !== user.id || !consentNeeded(e)) redirect("/account");
  if (e.consent_signed_at) redirect(back(here, "This form is already signed.", "ok"));

  const now = new Date();
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const minor = ageOn(e.date_of_birth, today) < 18;
  const athlete = parseStrokes(String(fd.get("athlete_signature") ?? ""));
  if (!athlete) redirect(back(here, `${e.bowler_first} needs to sign in the first box.`));
  const parentName = str(fd, "parent_name"), parentUsbc = str(fd, "parent_usbc");
  const parentSig = minor ? parseStrokes(String(fd.get("parent_signature") ?? "")) : null;
  if (minor && parentName.length < 3) redirect(back(here, "Please enter the parent or guardian's full name."));
  if (minor && !parentSig) redirect(back(here, "The parent or guardian needs to sign in the second box."));
  if (parentUsbc && !/^[0-9A-Za-z-]{4,20}$/.test(parentUsbc)) redirect(back(here, "That parent USBC ID doesn't look right. You can leave it blank."));
  if (fd.get("agree") !== "on") redirect(back(here, "Please check the box to agree to sign on screen."));

  const bowler = `${e.bowler_first} ${e.bowler_last}`;
  const pdf = await filledConsentForm(CONSENT_FORM_PDF, {
    athlete: { name: bowler, usbc: e.usbc_id ?? "", strokes: athlete },
    parent: minor ? { name: parentName, usbc: parentUsbc, strokes: parentSig! } : null,
    date: now.toLocaleDateString("en-US", { timeZone: "America/New_York" }),
    event: e.tournament_name, eventDate: dateRange(e.start_date, e.end_date), center: e.center_name,
    signedAt: now.toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "long", timeStyle: "long" }),
    account: `${user.first_name} ${user.last_name}, ${user.email}`,
  });
  const { changes } = await run(
    `INSERT INTO consent_forms (entry_id, method, parent_name, signed_at, pdf) VALUES (?, 'screen', ?, ?, ?)
     ON CONFLICT (entry_id) DO NOTHING`,
    [e.id, minor ? parentName : null, now.toISOString(), pdf],
  );
  if (changes) {
    // The form is saved by now, so a problem with email never loses it.
    await Promise.allSettled(adminEmails().map((a) => sendEmail(
      a, `Consent form signed: ${bowler}, ${e.tournament_name}`,
      `The USBC Consent Form for ${bowler} is signed for ${e.tournament_name} (${dateRange(e.start_date, e.end_date)}).\n` +
        `${minor ? `Parent or guardian: ${parentName}\n` : ""}\nView or print it (sign in as an admin):\n${siteUrl()}/consent/${e.id}/pdf\n\nAll entries:\n${siteUrl()}/admin/tournaments/${e.tournament_id}\n`,
    )));
  }
  redirect(back(here, "Signed. The tournament director has it on file.", "ok"));
}
