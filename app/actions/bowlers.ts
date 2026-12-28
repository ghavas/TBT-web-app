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
    is_family: str(fd, "is_family") === "no" ? 0 : 1,
  };
  if (str(fd, "ask_family") && !["yes", "no"].includes(str(fd, "is_family"))) redirect(back(here, "Please say whether this bowler is part of your family."));
  if (!b.first_name || !b.last_name) redirect(back(here, "Please enter the bowler's first and last name."));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date_of_birth)) redirect(back(here, "Please enter a date of birth."));
  if (!["Boys", "Girls"].includes(b.category)) redirect(back(here, "Please choose boys or girls for this bowler."));
  if (b.average === null) redirect(back(here, "Please enter the bowler's entering average."));
  if (b.average < 0 || b.average > 300) redirect(back(here, "Average must be between 0 and 300."));
  if (!b.usbc_id) redirect(back(here, "Please enter the bowler's USBC ID so the average can be checked."));
  if (!/^[0-9A-Za-z-]{4,20}$/.test(b.usbc_id)) redirect(back(here, "That USBC ID doesn't look right."));
  return b;
}

export async function addBowler(fd: FormData) {
  const user = await requireUser();
  const next = str(fd, "next");
  const b = readBowler(fd, "/account/bowlers/new" + (next ? `?next=${encodeURIComponent(next)}` : ""));
  await run(
    `INSERT INTO bowlers (user_id, first_name, last_name, date_of_birth, category, usbc_id, average, graduation_year, is_family)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [user.id, b.first_name, b.last_name, b.date_of_birth, b.category, b.usbc_id, b.average, b.graduation_year, b.is_family],
  );
  revalidatePath("/account");
  if (next.startsWith("/register/")) redirect(next);
  redirect("/account?ok=" + encodeURIComponent(b.is_family ? `${b.first_name} is added.` : `${b.first_name} is added and marked Not registered. The tournament director will contact their family.`));
}

export async function updateBowler(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("id"));
  const owned = await get<{ id: number; is_family: number }>("SELECT id, is_family FROM bowlers WHERE id = ? AND user_id = ?", [id, user.id]);
  if (!owned) redirect("/account");
  const b = readBowler(fd, `/account/bowlers/${id}`);
  // Without the question on the form, keep what was saved before.
  const isFamily = str(fd, "ask_family") ? b.is_family : owned.is_family;
  await run(
    `UPDATE bowlers SET first_name=?, last_name=?, date_of_birth=?, category=?, usbc_id=?, average=?, graduation_year=?, is_family=?
     WHERE id = ? AND user_id = ?`,
    [b.first_name, b.last_name, b.date_of_birth, b.category, b.usbc_id, b.average, b.graduation_year, isFamily, id, user.id],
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
