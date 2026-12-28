import Link from "next/link";
import { notFound } from "next/navigation";
import { signConsent } from "@/app/actions/consent";
import Flash from "@/components/Flash";
import SignaturePad from "@/components/SignaturePad";
import { requireUser } from "@/lib/auth";
import { consentEntry, consentNeeded } from "@/lib/consentdata";
import { ageOn, dateRange } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "USBC Consent Form", robots: { index: false } };

const BLANK = "/forms/usbc-consent-form.pdf";
// The certifications on USBC's form, word for word.
const TERMS = [
  "I have read and understand Rule 400 as it applies to participating in this competition and the effect it may have on USBC Youth membership.",
  "I understand that accepting prizes in violation of Rule 400, is subject to disciplinary action including the potential loss of USBC Youth membership.",
  "I understand that by bowling in or accepting any prizes from this competition, my eligibility to compete in grade/high school and collegiate athletics may be jeopardized.",
  "I understand that to ensure compliance with grade, high school and collegiate competition, I should check with that compliance officer and/or athletic/activities association.",
  "I agree, as the parent or guardian, that I have access to and have read the U.S. Center for SafeSport policies, adopted by USBC, which are available at https://www.bowl.com/Registered_Volunteer_Program/RVP_Home/RVP_Policies/.",
  "I agree, as the parent or guardian, that I (or an authorized adult I have designated) will be in the presence of my child at all times during any Adult/Youth league or tournament.",
];

export default async function ConsentPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const user = await requireUser(`/consent/${id}`);
  const e = await consentEntry(Number(id));
  if (!e || e.user_id !== user.id || (!consentNeeded(e) && !e.consent_signed_at)) notFound();
  const minor = ageOn(e.date_of_birth, new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" })) < 18;
  const bowler = `${e.bowler_first} ${e.bowler_last}`;

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <p className="meta"><Link href="/account">← My account</Link></p>
      <h1 style={{ textAlign: "center" }}>USBC Consent Form</h1>
      <p className="meta" style={{ textAlign: "center" }}>{bowler} · {e.tournament_name} · {dateRange(e.start_date, e.end_date)}</p>
      <Flash searchParams={searchParams} />
      {e.consent_signed_at ? (
        <div className="card" style={{ textAlign: "center" }}>
          <p><span className="badge paid">On file</span></p>
          <p>{e.consent_method === "paper" ? "The tournament director has your signed paper form." : `Signed ${new Date(e.consent_signed_at).toLocaleDateString("en-US", { timeZone: "America/New_York" })}.`}</p>
          {e.consent_method !== "paper" && <a className="btn" href={`/consent/${e.id}/pdf`} target="_blank" rel="noreferrer">View or save the signed form</a>}
        </div>
      ) : (
        <form action={signConsent} className="card">
          <input type="hidden" name="id" value={e.id} />
          <p>USBC needs this form on file before a youth bowler takes part in an adult event with prizes other than scholarships or trophies. It covers this event only.</p>
          <p><a href={BLANK} target="_blank" rel="noreferrer">See the official form</a></p>
          <h3>By signing this form, I certify:</h3>
          <ol className="consent-terms">{TERMS.map((t) => <li key={t}>{t}</li>)}</ol>

          <h3>Athlete</h3>
          <p>{bowler}<br /><span className="meta">USBC ID {e.usbc_id ?? "not given"}</span></p>
          <SignaturePad name="athlete_signature" label={`${e.bowler_first}'s signature`} />

          {minor && (
            <>
              <h3>Parent or legal guardian</h3>
              <div className="grid two" style={{ marginBottom: "1rem" }}>
                <div><label htmlFor="parent_name">Full name</label><input id="parent_name" name="parent_name" autoComplete="name" defaultValue={`${user.first_name} ${user.last_name}`} required /></div>
                <div><label htmlFor="parent_usbc">USBC ID <span className="hint">(if you have one)</span></label><input id="parent_usbc" name="parent_usbc" /></div>
              </div>
              <SignaturePad name="parent_signature" label="Parent or guardian's signature" />
            </>
          )}
          <label className="inline">
            <input type="checkbox" name="agree" required />
            <span>{minor ? "We each signed our own name, and we" : "I signed my own name, and I"} agree to sign this form on screen instead of on paper.</span>
          </label>
          <div className="form-actions"><button className="btn gold block" type="submit">Submit signed form</button></div>
          <p className="hint" style={{ marginTop: ".8rem" }}>Prefer paper? <a href={BLANK} target="_blank" rel="noreferrer">Download the form</a>, sign it, and give it to the tournament director before bowling.</p>
        </form>
      )}
    </div>
  );
}
