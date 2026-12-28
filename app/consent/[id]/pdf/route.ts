import { currentUser, isAdmin } from "@/lib/auth";
import { get } from "@/lib/db";

export const dynamic = "force-dynamic";

// The signed form, for the family who signed it and for admins only.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  const { id } = await ctx.params;
  const f = user && await get<{ user_id: number; pdf: ArrayBuffer | null }>(
    "SELECT e.user_id, c.pdf FROM consent_forms c JOIN entries e ON e.id = c.entry_id WHERE c.entry_id = ?", [Number(id)],
  );
  if (!f || !f.pdf || (f.user_id !== user.id && !isAdmin(user))) return new Response("Not found", { status: 404 });
  return new Response(f.pdf, {
    headers: {
      "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="usbc-consent-form-${Number(id)}.pdf"`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    },
  });
}
