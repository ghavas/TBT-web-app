import Flash from "@/components/Flash";
import { resetPassword } from "../actions/auth";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="narrow centered">
      <h1>Choose a new password</h1>
      <Flash searchParams={searchParams} />
      <form action={resetPassword} className="card">
        <input type="hidden" name="token" value={sp.token ?? ""} />
        <label htmlFor="password">New password <span className="hint">(at least 8 characters)</span></label>
        <input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required />
        <div className="form-actions">
          <button className="btn block" type="submit">Save password</button>
        </div>
      </form>
    </div>
  );
}
