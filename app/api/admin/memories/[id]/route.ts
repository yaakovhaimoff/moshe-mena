import { currentAdminEmail } from "@/lib/server/auth";
import { supabaseService } from "@/lib/supabase/server";

/** Permanently deletes a memory and its media file. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/memories/[id]">) {
  const email = await currentAdminEmail();
  if (!email) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;

  const sb = supabaseService();
  const { data: m } = await sb.from("memories").select("status, media_paths").eq("id", id).single();
  if (!m) return Response.json({ error: "not found" }, { status: 404 });
  if (m.media_paths?.length) await sb.storage.from(m.status === "published" ? "published" : "pending").remove(m.media_paths);
  const { error } = await sb.from("memories").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  await sb.from("audit_log").insert({ admin_email: email, action: "delete", memory_id: id });
  return Response.json({ ok: true });
}
