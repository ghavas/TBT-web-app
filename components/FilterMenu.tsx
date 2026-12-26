"use client";
import { useRouter } from "next/navigation";

// Shows the chosen group of entries as soon as it's picked.
export default function FilterMenu({ base, value, options }: { base: string; value: string; options: readonly (readonly [string, string])[] }) {
  const router = useRouter();
  return (
    <select aria-label="Show entries" value={value} style={{ width: "auto", maxWidth: "100%" }} onChange={(e) => router.push(e.target.value === "all" ? base : `${base}?show=${e.target.value}`)}>
      {options.map(([k, label]) => <option key={k} value={k}>Show: {label}</option>)}
    </select>
  );
}
