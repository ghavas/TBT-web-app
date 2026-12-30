import TestBanner from "@/components/TestBanner";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import LiveBoard from "@/components/LiveBoard";
import { tournamentBySlug } from "@/lib/data";
import { dateRange } from "@/lib/format";
import { LIVE_HEADER, liveBase, liveHref } from "@/lib/livehost";
import { siteUrl } from "@/lib/payments";
import { standingsFor } from "@/lib/standings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Live scores" };

export default async function LivePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = await tournamentBySlug(slug);
  if (!t || t.status === "draft" || !t.live_scoring) notFound();
  const onLiveHost = !!(await headers()).get(LIVE_HEADER);
  // Old links and bookmarks move to the live scoring address.
  if (!onLiveHost && liveBase() && !t.is_test) redirect(liveHref(t));
  const initial = await standingsFor(t);
  return (
    <>
      <TestBanner on={t.is_test} />
      <p className="meta"><Link href={`${onLiveHost ? siteUrl() : ""}/tournaments/${t.slug}`}>← Tournament details</Link></p>
      <h1>{t.name}: live scores</h1>
      <p className="meta">{dateRange(t.start_date, t.end_date)} · {t.center_name} · {t.format || `${t.games} games`}</p>
      <LiveBoard initial={initial} slug={t.slug} />
    </>
  );
}
