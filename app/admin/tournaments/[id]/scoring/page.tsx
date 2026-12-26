import { ScoringScreen } from "@/components/ScoringScreen";

export const metadata = { title: "Live scoring" };
export const dynamic = "force-dynamic";

export default async function Scoring({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ScoringScreen id={id} backHref={`/admin/tournaments/${id}`} backLabel="Back to entries" />;
}
