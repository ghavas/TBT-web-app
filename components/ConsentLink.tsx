import Link from "next/link";

// Families: sign the form, or see that it's on file.
export default function ConsentLink({ id, signedAt }: { id: number; signedAt: string | null }) {
  return signedAt
    ? <Link href={`/consent/${id}`}>Consent form on file</Link>
    : <Link className="btn small" href={`/consent/${id}`}>Sign consent form</Link>;
}
