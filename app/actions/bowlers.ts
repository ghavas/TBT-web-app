"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { get, run } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { back } from "@/lib/format";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const intOrNull = (v: string) => (v && /^\d+$/.test(v) ? Number(v) : null);

function readBowler(fd: FormData, here: string) {
  const b = {
    first_name: str(fd, "first_name"),
    last_name: str(fd, "last_name"),
    date_of_birth: str(fd, "date_of_birth"),
    category: str(fd, "category"),
    usbc_id: str(fd, "usbc_id") || null,
    average: intOrNull(str(fd, "average")),
    graduation_year: intOrNull(str(fd, "graduation_year")),
  };
  if (!b.first_name || !b.last_name) redirect(back(here, "Please enter the bowler's first and last name."));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date_of_birth)) redirect(back(here, "Please enter a date of birth."));
  if (!["Boys", "Girls"].includes(b.category)) redirect(back(here, "Please choose who this bowler bowls with."));
  if (b.average !== null && (b.average < 0 || b.average > 300)) redirect(back(here, "Average must be between 0 and 300."));
  if (b.usbc_id && !/^[0-9A-Za-z-]{4,20}$/.test(b.usbc_id)) redirect(back(here, "That USBC ID doesn't look right."));
  return b;
}

export async function addBowler(fd: FormData) {
  const user = await requireUser();
  const next = str(fd, "next");
  const b = readBowler(fd, "/account/bowlers/new" + (next ? `?next=${encodeURIComponent(next)}` : ""));
  await run(
    `INSERT INTO bowlers (user_id, first_name, last_name, date_of_birth, category, usbc_id, average, graduation_year)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [user.id, b.first_name, b.last_name, b.date_of_birth, b.category, b.usbc_id, b.average, b.graduation_year],
  );
  revalidatePath("/account");
  if (next.startsWith("/register/")) redirect(next);
  redirect("/account?ok=" + encodeURIComponent(`${b.first_name} is added.`));
}

export async function updateBowler(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("id"));
  const owned = await get<{ id: number }>("SELECT id FROM bowlers WHERE id = ? AND user_id = ?", [id, user.id]);
  if (!owned) redirect("/account");
  const b = readBowler(fd, `/account/bowlers/${id}`);
  await run(
    `UPDATE bowlers SET first_name=?, last_name=?, date_of_birth=?, category=?, usbc_id=?, average=?, graduation_year=?
     WHERE id = ? AND user_id = ?`,
    [b.first_name, b.last_name, b.date_of_birth, b.category, b.usbc_id, b.average, b.graduation_year, id, user.id],
  );
  redirect("/account?ok=" + encodeURIComponent("Bowler details saved."));
}

export async function deleteBowler(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("id"));
  const paid = await get<{ n: number }>(
    "SELECT COUNT(*) AS n FROM entries WHERE bowler_id = ? AND user_id = ? AND status = 'paid'",
    [id, user.id],
  );
  if (paid && paid.n > 0) redirect(back("/account", "This bowler has paid entries, so contact the tournament director to remove them."));
  await run("DELETE FROM bowlers WHERE id = ? AND user_id = ?", [id, user.id]);
  redirect("/account?ok=" + encodeURIComponent("Bowler removed."));
}

export async function updateProfile(fd: FormData) {
  const user = await requireUser();
  const first = str(fd, "first_name");
  const last = str(fd, "last_name");
  if (!first || !last) redirect(back("/account", "Please enter your name."));
  await run("UPDATE users SET first_name=?, last_name=?, phone=? WHERE id=?", [first, last, str(fd, "phone") || null, user.id]);
  redirect("/account?ok=" + encodeURIComponent("Your details are saved."));
}
