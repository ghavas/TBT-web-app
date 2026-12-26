// Reads the secret settings under the app's own names, or the names they were saved under in Vercel.
// Setting names are case-sensitive, and Vercel does not allow a secret setting to be renamed.
const e = process.env;

export function databaseUrl(): string {
  return (e.DATABASE_URL || e.Database_URL || "").trim();
}

export function databaseAuthToken(): string | undefined {
  return (e.DATABASE_AUTH_TOKEN || e.Database_Auth_Token || "").trim() || undefined;
}

// The first one that is long enough to be safe, or "" if none is.
export function sessionSecret(): string {
  return [e.SESSION_SECRET, e.Session_Secret, e.SECRET_CODE].find((s) => (s || "").length >= 32) || "";
}
