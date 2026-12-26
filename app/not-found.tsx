import Link from "next/link";
export default function NotFound() {
  return (
    <div className="narrow">
      <h1>Page not found</h1>
      <p className="meta">That page isn't here. It may be a tournament that hasn't been posted yet.</p>
      <Link className="btn" href="/">Choose tournaments</Link>
    </div>
  );
}
