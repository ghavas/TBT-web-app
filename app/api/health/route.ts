import { createClient } from "@libsql/client";
import { databaseAuthToken, databaseUrl, sessionSecret } from "../../../lib/settings";

export const dynamic = "force-dynamic";

// Quick setup check: says which settings are present and whether the database answers.
// Shows no values, only yes/no and the database's error code.
export async function GET() {
  const url = databaseUrl();
  const settings = {
    DATABASE_URL: url ? (url.startsWith("libsql://") || url.startsWith("https://") ? "set" : "set, but should start with libsql://") : "missing",
    DATABASE_AUTH_TOKEN: databaseAuthToken() ? "set" : "missing",
    SESSION_SECRET: sessionSecret() ? "set" : "missing or shorter than 32 characters",
    ADMIN_EMAILS: process.env.ADMIN_EMAILS ? "set" : "missing",
    SITE_URL: process.env.SITE_URL ? "set" : "missing",
    payments: ["VENMO_HANDLE", "CASHAPP_CASHTAG", "ZELLE_RECIPIENT"].filter((k) => process.env[k]).length + " of 3 set",
  };
  let database = "not checked";
  if (url) {
    try {
      const c = createClient({ url, authToken: databaseAuthToken() });
      await c.execute("SELECT 1");
      database = "ok";
    } catch (e) {
      const err = e as { code?: string; message?: string };
      database = `error: ${err.code ?? "unknown"} ${String(err.message ?? "").replace(/\S*(token|secret|key)\S*/gi, "[hidden]").slice(0, 160)}`;
    }
  }
  return Response.json({ settings, database }, { headers: { "Cache-Control": "no-store" } });
}
