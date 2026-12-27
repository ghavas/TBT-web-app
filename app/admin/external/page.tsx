import Link from "next/link";
import Flash from "@/components/Flash";
import { EXTERNAL_STATES, listExternalEvents } from "@/lib/data";
import { dateRange } from "@/lib/format";
import { deleteExternalEvent, saveExternalEvent } from "@/app/actions/admin";

export const metadata = { title: "Other tournaments" };
export const dynamic = "force-dynamic";

export default async function ExternalAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const events = await listExternalEvents();
  const editing = events.find((e) => e.id === Number(sp.edit));
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div style={{ maxWidth: 860 }}>
      <h1>Other tournaments</h1>
      <p className="meta">Links to tournaments run by others in PA, NJ and DE. They show on the public <Link href="/other-tournaments">Other Tournaments</Link> page until their date passes.</p>
      <Flash searchParams={searchParams} />
      <form action={saveExternalEvent} className="card" key={editing?.id ?? "new"}>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <h3>{editing ? `Edit ${editing.name}` : "Add an event"}</h3>
        <label htmlFor="name">Event name</label>
        <input id="name" name="name" defaultValue={editing?.name} required />
        <div className="grid two">
          <div>
            <label htmlFor="state">State</label>
            <select id="state" name="state" defaultValue={editing?.state ?? "PA"}>
              {EXTERNAL_STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div><label htmlFor="city">City or town</label><input id="city" name="city" defaultValue={editing?.city ?? ""} /></div>
          <div><label htmlFor="start_date">Start date</label><input id="start_date" name="start_date" type="date" defaultValue={editing?.start_date} required /></div>
          <div><label htmlFor="end_date">End date <span className="hint">(if more than one day)</span></label><input id="end_date" name="end_date" type="date" defaultValue={editing?.end_date ?? ""} /></div>
        </div>
        <label htmlFor="center_name">Bowling center</label>
        <input id="center_name" name="center_name" defaultValue={editing?.center_name ?? ""} />
        <label htmlFor="url">Link to the event</label>
        <input id="url" name="url" type="url" inputMode="url" defaultValue={editing?.url} placeholder="https://" required />
        <label htmlFor="notes">Short note <span className="hint">(optional, like "Youth scratch, 4 games")</span></label>
        <input id="notes" name="notes" defaultValue={editing?.notes ?? ""} />
        <div className="form-actions">
          <button className="btn" type="submit">{editing ? "Save changes" : "Add event"}</button>
          {editing && <Link className="btn ghost" href="/admin/external">Cancel</Link>}
        </div>
      </form>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Event</th><th>State</th><th>Dates</th><th></th></tr></thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} style={{ opacity: (e.end_date ?? e.start_date) < today ? 0.55 : 1 }}>
                <td><a href={e.url} target="_blank" rel="noopener noreferrer nofollow">{e.name}</a><div className="meta">{[e.center_name, e.city].filter(Boolean).join(", ")}</div></td>
                <td>{e.state}</td>
                <td className="meta">{dateRange(e.start_date, e.end_date)}{(e.end_date ?? e.start_date) < today ? " (past)" : ""}</td>
                <td className="row" style={{ flexWrap: "nowrap" }}>
                  <Link className="btn ghost small" href={`/admin/external?edit=${e.id}`}>Edit</Link>
                  <form action={deleteExternalEvent}>
                    <input type="hidden" name="id" value={e.id} />
                    <button className="btn ghost small" type="submit">Remove</button>
                  </form>
                </td>
              </tr>
            ))}
            {events.length === 0 && <tr><td colSpan={4} className="meta">No events yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
