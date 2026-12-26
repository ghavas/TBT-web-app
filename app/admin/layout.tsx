import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <div className="tabs">
        <Link href="/admin">Dashboard</Link>
        <Link href="/admin/tournaments/new">New tournament</Link>
        <Link href="/admin/accounts">Families and bowlers</Link>
        <Link href="/admin/staff">Scorekeepers</Link>
        <Link href="/scorekeeper">Scorekeeper view</Link>
      </div>
      {children}
    </>
  );
}
