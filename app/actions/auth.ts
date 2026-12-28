"use server";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { get, run } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { createSession, destroySession } from "@/lib/session";
import { PHONE_ERROR, phoneOk } from "@/lib/bowler";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/payments";
import { back } from "@/lib/format";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/account");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signup(fd: FormData) {
  const first = str(fd, "first_name");
  const last = str(fd, "last_name");
  const email = str(fd, "email").toLowerCase();
  const phone = str(fd, "phone");
  const password = String(fd.get("password") ?? "");
  const next = safeNext(str(fd, "next"));
  const here = `/signup?next=${encodeURIComponent(next)}`;

  if (!first || !last) redirect(back(here, "Please enter your first and last name."));
  if (!EMAIL_RE.test(email)) redirect(back(here, "Please enter a valid email address."));
  if (!phoneOk(phone)) redirect(back(here, PHONE_ERROR));
  if (password.length < 8) redirect(back(here, "Your password needs at least 8 characters."));
  if (fd.get("adult") !== "on") redirect(back(here, "Accounts are for adults. A parent or guardian adds bowlers under 18."));

  const existing = await get<{ id: number }>("SELECT id FROM users WHERE email = ?", [email]);
  if (existing) redirect(back(here, "An account with that email already exists. Try signing in."));

  const hash = await bcrypt.hash(password, 11);
  const { lastId } = await run(
    "INSERT INTO users (email, password_hash, first_name, last_name, phone) VALUES (?, ?, ?, ?, ?)",
    [email, hash, first, last, phone],
  );
  await createSession(lastId!);
  redirect(next === "/account" ? "/account?ok=" + encodeURIComponent("Welcome! Add your bowlers to get started.") : next);
}

export async function login(fd: FormData) {
  const email = str(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = safeNext(str(fd, "next"));
  const user = await get<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = ?",
    [email],
  );
  const ok = user ? await bcrypt.compare(password, user.password_hash) : await bcrypt.compare(password, "$2b$11$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
  if (!user || !ok) redirect(back(`/login?next=${encodeURIComponent(next)}`, "That email and password don't match."));
  await createSession(user.id);
  redirect(next === "/account" && isAdmin({ email }) ? "/admin" : next); // directors land on the admin dashboard
}

export async function logout() {
  await destroySession();
  redirect("/");
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export async function requestReset(fd: FormData) {
  const email = str(fd, "email").toLowerCase();
  const user = await get<{ id: number; first_name: string }>("SELECT id, first_name FROM users WHERE email = ?", [email]);
  if (user) {
    const token = randomBytes(32).toString("hex");
    await run("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))", [
      sha(token),
      user.id,
    ]);
    const link = `${siteUrl()}/reset?token=${token}`;
    await sendEmail(
      email,
      "Reset your True Bowling Tournaments password",
      `Hi ${user.first_name},\n\nUse this link within one hour to choose a new password:\n${link}\n\nIf you didn't ask for this, you can ignore this email.`,
    );
  }
  redirect("/forgot?ok=" + encodeURIComponent("If that email has an account, a reset link is on its way."));
}

export async function resetPassword(fd: FormData) {
  const token = str(fd, "token");
  const password = String(fd.get("password") ?? "");
  const here = `/reset?token=${encodeURIComponent(token)}`;
  if (password.length < 8) redirect(back(here, "Your password needs at least 8 characters."));
  const row = await get<{ user_id: number }>(
    "SELECT user_id FROM password_resets WHERE token_hash = ? AND used = 0 AND expires_at > datetime('now')",
    [sha(token)],
  );
  if (!row) redirect(back("/forgot", "That reset link has expired. Please ask for a new one."));
  await run("UPDATE users SET password_hash = ? WHERE id = ?", [await bcrypt.hash(password, 11), row.user_id]);
  await run("UPDATE password_resets SET used = 1 WHERE token_hash = ?", [sha(token)]);
  await createSession(row.user_id);
  redirect("/account?ok=" + encodeURIComponent("Your password is updated."));
}
