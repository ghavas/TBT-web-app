import { notFound } from "next/navigation";
import Flash from "@/components/Flash";
import TournamentForm from "@/components/TournamentForm";
import { tournamentById } from "@/lib/data";
import { saveTournament } from "@/app/actions/admin";

export const metadata = { title: "Edit tournament" };

export default async function EditTournament({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const t = await tournamentById(Number(id));
  if (!t) notFound();
  return (
    <div style={{ maxWidth: 820 }}>
      <h1>Edit {t.name}</h1>
      <Flash searchParams={searchParams} />
      <TournamentForm action={saveTournament} t={t} />
    </div>
  );
}
