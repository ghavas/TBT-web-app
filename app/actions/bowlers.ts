"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { get, run } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PHONE_ERROR, phoneOk, readBowlerForm } from "@/lib/bowler";
import { back } from "@/lib/format";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

function readBowler(fd: FormData, here: string, savedBirthday = "") {
  const r = readBowlerForm(fd, savedBirthday);
  if ("error" in r) redirect(back(here, r.error));
  return r;
}

export async function addBowler(fd: FormData) {
  const user = await requireUser();
  const next = str(fd, "next");
  const { bowler: b, madeAdult } = readBowler(fd, "/account/bowlers/new" + (next ? `?next=${encodeURIComponent(next)}` : ""));
  await run(
    `INSERT INTO bowlers (user_id, first_name, last_name, date_of_birth, category, usbc_id, average, is_family, is_senior)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [user.id, b.first_name, b.last_name, b.date_of_birth, b.category, b.usbc_id, b.average, b.is_family, b.is_senior],
  );
  revalidatePath("/account");
  if (next.startsWith("/register/")) redirect(next);
  redirect("/account?ok=" + encodeURIComponent(b.is_family ? `${b.first_name} is added${madeAdult ? " as an Adult, based on the birthday you entered" : ""}.` : `${b.first_name} is added and marked Not registered. The tournament director will contact their family.`));
}

export async function updateBowler(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get("id"));
  const owned = await get<{ id: number; is_family: number; date_of_birth: string }>("SELECT id, is_family, date_of_birth FROM bowlers WHERE id = ? AND user_id = ?", [id, user.id]);
  if (!owned) redirect("/account");
  const { bowler: b } = readBowler(fd, `/account/bowlers/${id}`, owned.date_of_birth);
  // Without the question on the form, keep what was saved before.
  const isFamily = str(fd, "ask_family") ? b.is_family : owned.is_family;
  await run(
    `UPDATE bowlers SET first_name=?, last_name=?, date_of_birth=?, category=?, usbc_id=?, average=?, is_family=?, is_senior=?
     WHERE id = ? AND user_id = ?`,
    [b.first_name, b.last_name, b.date_of_birth, b.category, b.usbc_id, b.average, isFamily, b.is_senior, id, user.id],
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
  // A doubles partner can't stay entered alone.
  await run(`UPDATE entries SET status = 'cancelled' WHERE status = 'pending' AND team_ref IN
    (SELECT team_ref FROM entries WHERE bowler_id = ? AND user_id = ? AND status = 'pending')`, [id, user.id]);
  await run("DELETE FROM bowlers WHERE id = ? AND user_id = ?", [id, user.id]);
  redirect("/account?ok=" + encodeURIComponent("Bowler removed."));
}

export async function updateProfile(fd: FormData) {
  const user = await requireUser();
  const first = str(fd, "first_name");
  const last = str(fd, "last_name");
  if (!first || !last) redirect(back("/account", "Please enter your name."));
  if (!phoneOk(str(fd, "phone"))) redirect(back("/account", PHONE_ERROR));
  await run("UPDATE users SET first_name=?, last_name=?, phone=? WHERE id=?", [first, last, str(fd, "phone"), user.id]);
  redirect("/account?ok=" + encodeURIComponent("Your details are saved."));
}
