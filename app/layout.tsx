import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { currentUser, isAdmin, isScorekeeper } from "@/lib/auth";
import { logout } from "./actions/auth";
import Menu from "@/components/Menu";
import { AF_MEMORIAL } from "@/lib/annual";

export const metadata: Metadata = {
  title: { default: "True Bowling Tournaments", template: "%s | True Bowling Tournaments" },
  description: "Youth bowling scholarship tournaments and Jr Gold qualifiers. Register, pay and follow live scores.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a1930" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <div className="inner">
            <Link href="/" className="brand">
              <span className="logo">TrueBowling Tournaments</span>
            </Link>
            <nav className="nav">
              <Menu
                label="Tournaments"
                name="Tournaments menu"
                items={[
                  { href: "/youth", label: "TBT Youth" },
                  { href: "/adult", label: "TBT Adult" },
                  { href: "/other-tournaments", label: "Other Tournaments" },
                  { href: AF_MEMORIAL.path, label: AF_MEMORIAL.name },
                ]}
              />
              {user ? (
                <>
                  <Link href="/account">Bowler Account</Link>
                  {isAdmin(user) && <Link href="/admin" className="admin-link">Admin</Link>}
                  {isScorekeeper(user) && !isAdmin(user) && <Link href="/scorekeeper">Enter scores</Link>}
                  <form action={logout}>
                    <button className="linklike" type="submit">Sign out</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login">Sign in</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site">
          True Bowling Tournaments · Youth scholarship events and Jr Gold qualifiers
        </footer>
      </body>
    </html>
  );
}
