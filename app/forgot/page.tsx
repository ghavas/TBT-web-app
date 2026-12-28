import Flash from "@/components/Flash";
import { requestReset } from "../actions/auth";

export const metadata = { title: "Reset password" };

export default function ForgotPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return (
    <div className="narrow centered">
      <h1>Reset your password</h1>
      <Flash searchParams={searchParams} />
      <form action={requestReset} className="card">
        <label htmlFor="email">Email on your account</label>
        <input id="email" name="email" type="email" required />
        <div className="form-actions">
          <button className="btn block" type="submit">Email me a reset link</button>
        </div>
      </form>
    </div>
  );
}
