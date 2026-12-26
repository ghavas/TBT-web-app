import "server-only";
import { redirect } from "next/navigation";
import { get } from "./db";
import { readSession } from "./session";
import type { User } from "./types";

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdmin(user: Pick<User, "email"> | null | undefined) {
  return !!user && adminEmails().includes(user.email.toLowerCase());
}

// Scorekeepers enter game scores and see squads and lanes. Nothing else: no payments, contacts or settings.
export function isScorekeeper(user: Pick<User, "email" | "role"> | null | undefined) {
  return !!user && (user.role === "scorekeeper" || isAdmin(user));
}

export async function currentUser(): Promise<User | null> {
  const id = await readSession();
  if (!id) return null;
  const user = await get<User>(
    "SELECT id, email, first_name, last_name, phone, role, created_at FROM users WHERE id = ?",
    [id],
  );
  return user ?? null;
}

export async function requireUser(next?: string): Promise<User> {
  const user = await currentUser();
  if (!user) redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return user;
}

export async function requireScorekeeper(): Promise<User> {
  const user = await requireUser("/scorekeeper");
  if (!isScorekeeper(user)) redirect("/account?error=" + encodeURIComponent("That page is for tournament staff."));
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser("/admin");
  if (!isAdmin(user)) redirect("/account?error=" + encodeURIComponent("That page is for tournament staff."));
  return user;
}
