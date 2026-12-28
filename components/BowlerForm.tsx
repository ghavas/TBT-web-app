import type { Bowler } from "@/lib/types";
import { bowlsInCutoffYear } from "@/lib/format";

export default function BowlerForm({
  action,
  bowler,
  next,
  submitLabel,
  askFamily,
}: {
  action: (fd: FormData) => Promise<void>;
  bowler?: Bowler;
  next?: string;
  submitLabel: string;
  askFamily?: boolean;
}) {
  const cutoff = bowlsInCutoffYear();
  return (
    <form action={action} className="card">
      {bowler && <input type="hidden" name="id" value={bowler.id} />}
      {next && <input type="hidden" name="next" value={next} />}
      <div className="grid two">
        <div>
          <label htmlFor="first_name">First name</label>
          <input id="first_name" name="first_name" defaultValue={bowler?.first_name} required />
        </div>
        <div>
          <label htmlFor="last_name">Last name</label>
          <input id="last_name" name="last_name" defaultValue={bowler?.last_name} required />
        </div>
        <div>
          <label htmlFor="date_of_birth">Date of birth <span className="hint">(sets Bowls in and the age division)</span></label>
          <input id="date_of_birth" name="date_of_birth" type="date" defaultValue={bowler?.date_of_birth} required />
        </div>
        <div>
          <label htmlFor="category">Boys or girls</label>
          <select id="category" name="category" defaultValue={bowler?.category ?? ""} required>
            <option value="" disabled>Choose…</option>
            <option value="Boys">Boys / Men</option>
            <option value="Girls">Girls / Women</option>
          </select>
        </div>
        <div>
          <label htmlFor="usbc_id">USBC ID <span className="hint">(on the USBC card; used to check averages)</span></label>
          <input id="usbc_id" name="usbc_id" defaultValue={bowler?.usbc_id ?? ""} placeholder="e.g. 1234-56789" required />
        </div>
        <div>
          <label htmlFor="average">Entering average</label>
          <input id="average" name="average" type="number" min={0} max={300} defaultValue={bowler?.average ?? ""} required />
        </div>
        <div>
          <label htmlFor="graduation_year">High school graduation year <span className="hint">(optional)</span></label>
          <input id="graduation_year" name="graduation_year" type="number" min={2020} max={2045} defaultValue={bowler?.graduation_year ?? ""} />
        </div>
      </div>
      {askFamily && (
        <fieldset className="family-q" style={{ marginTop: "1rem", border: "1px solid var(--field-line)", borderRadius: 10, padding: ".8rem 1rem" }}>
          <legend><strong>Is this bowler part of your family?</strong></legend>
          <input type="hidden" name="ask_family" value="1" />
          <label style={{ display: "flex", gap: ".5rem", alignItems: "center", fontWeight: 400 }}>
            <input type="radio" name="is_family" value="yes" defaultChecked={bowler ? bowler.is_family === 1 : undefined} required style={{ width: "auto" }} /> Yes, they&apos;re family
          </label>
          <label style={{ display: "flex", gap: ".5rem", alignItems: "center", fontWeight: 400 }}>
            <input type="radio" name="is_family" value="no" defaultChecked={bowler ? bowler.is_family === 0 : undefined} style={{ width: "auto" }} /> No, I&apos;m signing them up for someone else
          </label>
          <p className="hint" style={{ margin: ".4rem 0 0" }}>
            You can still add a bowler who isn&apos;t family. They&apos;ll show as Not registered until the tournament director
            contacts their family, so their scores and average go under the right family name.
          </p>
        </fieldset>
      )}
      <p className="hint" style={{ marginTop: "0.8rem" }}>
        Bowls in is set from the date of birth: Youth if 18 or under on Aug 1, {cutoff}, Adult if older, and Adult* (Senior) if over 50.
      </p>
      <p className="hint">
        We only ask for what the tournament needs. Bowlers under 18 don't get their own logins; the parent or guardian
        manages everything from this account. Adults bowling in adult events can add themselves here too.
      </p>
      <div className="form-actions">
        <button className="btn" type="submit">{submitLabel}</button>
      </div>
    </form>
  );
}
