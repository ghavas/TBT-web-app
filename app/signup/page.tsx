import Link from "next/link";
import Flash from "@/components/Flash";
import { signup } from "../actions/auth";

export const metadata = { title: "Create a Bowler Account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = sp.next ?? "/account";
  return (
    <div className="narrow">
      <h1>Create your Bowler Account</h1>
      <p className="meta">
        One Bowler Account per family. Parents and guardians sign up here, then add each bowler. Bowlers 18 and older can
        make their own.
      </p>
      <Flash searchParams={searchParams} />
      <form action={signup} className="card">
        <input type="hidden" name="next" value={next} />
        <div className="grid two">
          <div>
            <label htmlFor="first_name">First name</label>
            <input id="first_name" name="first_name" autoComplete="given-name" required />
          </div>
          <div>
            <label htmlFor="last_name">Last name</label>
            <input id="last_name" name="last_name" autoComplete="family-name" required />
          </div>
        </div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="phone">Mobile phone <span className="hint">(how the tournament director reaches you)</span></label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" required />
        <label htmlFor="password">Password <span className="hint">(at least 8 characters)</span></label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <label className="inline">
          <input type="checkbox" name="adult" required />
          <span>I am 18 or older. I'm a parent or guardian of any bowler under 18 that I register.</span>
        </label>
        <div className="form-actions">
          <button className="btn block" type="submit">Create Bowler Account</button>
        </div>
        <p className="meta" style={{ marginTop: "1rem" }}>
          Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link>
        </p>
      </form>
    </div>
  );
}
