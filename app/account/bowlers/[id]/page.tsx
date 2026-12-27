import { notFound } from "next/navigation";
import Flash from "@/components/Flash";
import BowlerForm from "@/components/BowlerForm";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import type { Bowler } from "@/lib/types";
import { deleteBowler, updateBowler } from "@/app/actions/bowlers";

export const metadata = { title: "Edit bowler" };

export default async function EditBowler({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser("/account");
  const { id } = await params;
  const bowler = await get<Bowler>("SELECT * FROM bowlers WHERE id = ? AND user_id = ?", [Number(id), user.id]);
  if (!bowler) notFound();
  const first = await get<{ id: number }>("SELECT MIN(id) AS id FROM bowlers WHERE user_id = ?", [user.id]);
  const askFamily = bowler.id !== first?.id || bowler.is_family === 0;
  return (
    <div style={{ maxWidth: 720 }}>
      <h1>Edit {bowler.first_name}</h1>
      <Flash searchParams={searchParams} />
      <BowlerForm action={updateBowler} bowler={bowler} submitLabel="Save changes" askFamily={askFamily} />
      <form action={deleteBowler}>
        <input type="hidden" name="id" value={bowler.id} />
        <button className="btn ghost small" type="submit">Remove this bowler</button>
      </form>
    </div>
  );
}
