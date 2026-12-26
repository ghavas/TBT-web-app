import Flash from "@/components/Flash";
import BowlerForm from "@/components/BowlerForm";
import { requireUser } from "@/lib/auth";
import { addBowler } from "@/app/actions/bowlers";

export const metadata = { title: "Add a bowler" };

export default async function NewBowler({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("/account/bowlers/new");
  const sp = await searchParams;
  return (
    <div style={{ maxWidth: 720 }}>
      <h1>Add a bowler</h1>
      <Flash searchParams={searchParams} />
      <BowlerForm action={addBowler} next={sp.next} submitLabel="Add bowler" />
    </div>
  );
}
