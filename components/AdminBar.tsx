"use client";
import { usePathname } from "next/navigation";
import Menu from "./Menu";

const TABS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/tournaments/new", label: "New tournament" },
  { href: "/scorekeeper", label: "Enter scores" },
  { href: "/admin/streams", label: "Live streams" },
  { href: "/admin/accounts", label: "Bowler accounts" },
  { href: "/admin/staff", label: "Scorekeepers" },
  { href: "/admin/external", label: "Other tournaments" },
];

// Marks every admin page. The .admin-area class also switches the page to the admin colors (see globals.css).
export default function AdminBar({ name }: { name: string }) {
  const path = usePathname();
  const on = (href: string) =>
    href === "/scorekeeper"
      ? path.startsWith("/scorekeeper") || path.endsWith("/scoring")
      : href === "/admin"
        ? path === "/admin" || (/^\/admin\/tournaments\/\d+/.test(path) && !path.endsWith("/scoring"))
        : path.startsWith(href);
  const here = TABS.find((t) => on(t.href));
  return (
    <div className="admin-area">
      <div className="admin-banner">
        <div><strong>Admin</strong> <span>Tournament director: {name}</span></div>
        <Menu
          label={here ? `Menu: ${here.label}` : "Menu"}
          items={[...TABS.map((t) => ({ ...t, current: t === here })), { href: "/account", label: "My Bowler Account" }]}
        />
      </div>
    </div>
  );
}
