import type { EntryRow } from "@/lib/data";
import { bowlsIn } from "@/lib/format";

const Phone = ({ n }: { n: string }) => <a href={`tel:${n.replace(/[^\d+]/g, "")}`}>{n}</a>;

// Who to call about an entry. Adults are their own contact: name and phone, no email.
// Youth bowlers show the parent or guardian on the account.
export default function EntryContact({ e }: { e: EntryRow }) {
  const account = `${e.account_first} ${e.account_last}`;
  const bowler = `${e.bowler_first} ${e.bowler_last}`;
  const phone = e.account_phone?.trim();
  const email = <a href={`mailto:${e.account_email}`}>{e.account_email}</a>;
  if (bowlsIn(e.date_of_birth).label === "Youth") {
    return <>{account}<div className="meta">Parent or guardian</div><div className="meta">{email}{phone ? <> · <Phone n={phone} /></> : null}</div></>;
  }
  const same = account.trim().toLowerCase() === bowler.trim().toLowerCase();
  return (
    <>
      {bowler}
      <div className="meta">{phone ? <Phone n={phone} /> : <>No phone given · {email}</>}</div>
      {!same && <div className="meta">On {account}&apos;s account</div>}
    </>
  );
}
