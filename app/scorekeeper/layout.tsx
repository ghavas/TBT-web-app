import { requireScorekeeper } from "@/lib/auth";

export default async function ScorekeeperLayout({ children }: { children: React.ReactNode }) {
  await requireScorekeeper();
  return <>{children}</>;
}
