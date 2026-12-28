"use client";
import { useState } from "react";
import type { Bowler } from "@/lib/types";
import { bowlsIn, bowlsInCutoffYear } from "@/lib/format";

type Kind = "" | "youth" | "adult";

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
  const saved = bowler ? bowlsIn(bowler.date_of_birth, cutoff, bowler.is_senior) : null;
  const [type, setType] = useState<Kind>(saved ? (saved.label === "Youth" ? "youth" : "adult") : "");
  const adult = type === "adult";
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
          <label htmlFor="bowler_type">Youth or adult</label>
          <select id="bowler_type" name="bowler_type" value={type} onChange={(e) => setType(e.target.value as Kind)} required>
            <option value="" disabled>Choose…</option>
            <option value="youth">Youth (18 or under on Aug 1, {cutoff})</option>
            <option value="adult">Adult (over 18 on Aug 1, {cutoff})</option>
          </select>
        </div>
        {type === "youth" && (
          <div>
            <label htmlFor="date_of_birth">Date of birth <span className="hint">(sets the age division)</span></label>
            <input id="date_of_birth" name="date_of_birth" type="date" defaultValue={saved?.label === "Youth" ? bowler?.date_of_birth : ""} required />
          </div>
        )}
        {type && (
          <div>
            <label htmlFor="category">{adult ? "Gender" : "Boys or girls"}</label>
            <select id="category" name="category" defaultValue={bowler?.category ?? ""} required>
              <option value="" disabled>Choose…</option>
              <option value="Boys">{adult ? "Male" : "Boys"}</option>
              <option value="Girls">{adult ? "Female" : "Girls"}</option>
            </select>
          </div>
        )}
        {type && (
          <div>
            <label htmlFor="usbc_id">USBC ID <span className="hint">{adult ? "(optional)" : "(required; any SMART scholarship money is tied to it)"}</span></label>
            <input id="usbc_id" name="usbc_id" defaultValue={bowler?.usbc_id ?? ""} placeholder="e.g. 1234-56789" required={!adult} />
          </div>
        )}
        <div>
          <label htmlFor="average">Entering average</label>
          <input id="average" name="average" type="number" min={0} max={300} defaultValue={bowler?.average ?? ""} required />
        </div>
      </div>
      {adult && (
        <>
          <label className="inline">
            <input type="checkbox" name="adult_confirm" defaultChecked={!!saved && saved.label !== "Youth"} required />
            <span>This bowler was over 18 on August 1, {cutoff}.</span>
          </label>
          <label className="inline">
            <input type="checkbox" name="is_senior" defaultChecked={!!saved?.senior} />
            <span>Senior: this bowler was over 50 on August 1, {cutoff}.</span>
          </label>
        </>
      )}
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
        We only ask for what the tournament needs. Bowlers under 18 don't get their own logins; the parent or guardian
        manages everything from this account. Adults bowling in adult events can add themselves here too.
      </p>
      <div className="form-actions">
        <button className="btn" type="submit">{submitLabel}</button>
      </div>
    </form>
  );
}
