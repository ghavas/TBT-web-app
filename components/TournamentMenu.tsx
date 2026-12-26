import type { Tournament } from "@/lib/types";
import Menu from "./Menu";

export default function TournamentMenu({ t, small }: { t: Tournament; small?: boolean }) {
  const admin = `/admin/tournaments/${t.id}`;
  return (
    <Menu
      small={small}
      label={small ? "Options" : "Tournament options"}
      name={small ? `Options for ${t.name}` : undefined}
      items={[
        ...(small ? [{ href: admin, label: "Entries and payments" }] : []),
        { href: `${admin}/scoring`, label: "Enter scores" },
        { href: `${admin}/edit`, label: "Edit details and flyer" },
        { href: `${admin}/export`, label: "Download entries (CSV)", download: true },
        ...(t.status !== "draft"
          ? [{ href: `/tournaments/${t.slug}`, label: "Public page" }, { href: `/tournaments/${t.slug}/entries`, label: "Public entry list" }]
          : []),
      ]}
    />
  );
}
