import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import "./globals.css";
import { currentUser, isAdmin, isScorekeeper } from "@/lib/auth";
import { logout } from "./actions/auth";
import Menu from "@/components/Menu";
import { AF_MEMORIAL } from "@/lib/annual";
import { FINALS_HEADER, FINALS_URL } from "@/lib/finalshost";
import { LIVE_HEADER } from "@/lib/livehost";
import { siteUrl } from "@/lib/payments";

export const metadata: Metadata = {
  title: { default: "True Bowling Tournaments", template: "%s | True Bowling Tournaments" },
  description: "Youth bowling scholarship tournaments and Jr Gold qualifiers. Register, pay and follow live scores.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a1930" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // On the live scoring and finals addresses nobody is signed in, and the menu leads back to the main site.
  const h = await headers();
  const onLiveHost = !!h.get(LIVE_HEADER);
  const onFinalsHost = !!h.get(FINALS_HEADER);
  const away = onLiveHost || onFinalsHost;
  const site = away ? siteUrl() : "";
  const user = away ? null : await currentUser();
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <div className="inner">
            <Link href={site || "/"} className="brand">
              <span className="logo">TrueBowling Tournaments</span>
            </Link>
            <nav className="nav">
              <Menu
                label="Tournaments"
                name="Tournaments menu"
                items={[
                  { href: `${site}/youth`, label: "TBT Youth" },
                  { href: `${site}/adult`, label: "TBT Adult" },
                  { href: `${site}${AF_MEMORIAL.path}`, label: AF_MEMORIAL.name },
                ]}
              />
              <Link href={`${site}/other-tournaments`}>Other Tournaments</Link>
              <Link href={onFinalsHost ? "/" : onLiveHost ? FINALS_URL : "/finals"}>Watch Live</Link>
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
                  {onLiveHost && <Link href="/">All live scores</Link>}
                  <Link href={`${site}/${away ? "account" : "login"}`}>{away ? "Bowler Account" : "Sign in"}</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site">
          Youth Tournaments including Jr. Gold Qualifiers, Adult events, and the Allan Feid Sr. Memorial Tournament
          <br />
          All graphic work on flyers done by Mark Klem
          <br />
          True Bowling Tournaments Copyright © 2027
        </footer>
      </body>
    </html>
  );
}
