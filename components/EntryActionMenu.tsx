"use client";

// Runs the chosen action right away, after a check: a wrong pick here changes who counts as paid.
export default function EntryActionMenu({ bowler, options }: { bowler: string; options: { value: string; label: string }[] }) {
  if (!options.length) return null;
  return (
    <select
      name="action" aria-label={`Manage entry for ${bowler}`} style={{ width: 190 }} defaultValue=""
      onChange={(e) => {
        const el = e.currentTarget;
        const label = el.selectedOptions[0].text;
        if (window.confirm(`${label}\n\nApply this to ${bowler}?`)) el.form!.requestSubmit();
        else el.value = "";
      }}
    >
      <option value="" disabled>Choose…</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
