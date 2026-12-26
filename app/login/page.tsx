import Link from "next/link";
import Flash from "@/components/Flash";
import { login } from "../actions/auth";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = sp.next ?? "/account";
  return (
    <div className="narrow">
      <h1>Sign in</h1>
      <Flash searchParams={searchParams} />
      <form action={login} className="card">
        <input type="hidden" name="next" value={next} />
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        <div className="form-actions">
          <button className="btn block" type="submit">Sign in</button>
        </div>
        <p className="meta" style={{ marginTop: "1rem" }}>
          <Link href="/forgot">Forgot your password?</Link> · New here?{" "}
          <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link>
        </p>
      </form>
    </div>
  );
}
