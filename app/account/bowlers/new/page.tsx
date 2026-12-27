import Flash from "@/components/Flash";
import BowlerForm from "@/components/BowlerForm";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { addBowler } from "@/app/actions/bowlers";

export const metadata = { title: "Add a bowler" };

export default async function NewBowler({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser("/account/bowlers/new");
  const sp = await searchParams;
  // The first bowler on an account is the account's own family; every bowler after that gets the family question.
  const have = await get<{ n: number }>("SELECT COUNT(*) AS n FROM bowlers WHERE user_id = ?", [user.id]);
  return (
    <div style={{ maxWidth: 720 }}>
      <h1>Add a bowler</h1>
      <Flash searchParams={searchParams} />
      <BowlerForm action={addBowler} next={sp.next} submitLabel="Add bowler" askFamily={(have?.n ?? 0) > 0} />
    </div>
  );
}
