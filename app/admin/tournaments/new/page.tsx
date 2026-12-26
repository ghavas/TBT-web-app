import Flash from "@/components/Flash";
import TournamentForm from "@/components/TournamentForm";
import { saveTournament } from "@/app/actions/admin";

export const metadata = { title: "New tournament" };

export default function NewTournament({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return (
    <div style={{ maxWidth: 820 }}>
      <h1>New tournament</h1>
      <Flash searchParams={searchParams} />
      <TournamentForm action={saveTournament} />
    </div>
  );
}
