import { ScoringScreen } from "@/components/ScoringScreen";

export const metadata = { title: "Enter scores" };
export const dynamic = "force-dynamic";

export default async function KeeperScoring({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ScoringScreen id={id} backHref="/scorekeeper" backLabel="Scorekeeper dashboard" />;
}
