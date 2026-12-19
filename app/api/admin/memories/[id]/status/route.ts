import { z } from "zod";
import { currentAdminEmail } from "@/lib/server/auth";
import { supabaseService } from "@/lib/supabase/server";

const schema = z.object({ status: z.enum(["pending", "published", "hidden"]) });

/**
 * Changes a memory's status. Invariant: its media file lives in the public
 * `published` bucket if and only if status = 'published'. Moves files to keep that true.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/memories/[id]/status">) {
  const email = await currentAdminEmail();
  if (!email) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad request" }, { status: 400 });
  const next = parsed.data.status;

  const sb = supabaseService();
  const { data: m } = await sb.from("memories").select("status, media_paths").eq("id", id).single();
  if (!m) return Response.json({ error: "not found" }, { status: 404 });

  let mediaPaths: string[] = m.media_paths ?? [];
  const from = m.status === "published" ? "published" : "pending";
  const to = next === "published" ? "published" : "pending";
  if (mediaPaths.length && from !== to) {
    const moved: string[] = [];
    for (const old of mediaPaths) {
      const newPath = `m/${id}/${old.split("/").pop()}`;
      const { error } = await sb.storage.from(from).move(old, newPath, { destinationBucket: to });
      if (error) {
        // put back what already moved, so the memory and its files stay consistent
        for (const [i, p] of moved.entries()) await sb.storage.from(to).move(p, mediaPaths[i], { destinationBucket: from });
        return Response.json({ error: "move failed: " + error.message }, { status: 500 });
      }
      moved.push(newPath);
    }
    mediaPaths = moved;
  }

  const patch: Record<string, unknown> = { status: next, media_paths: mediaPaths };
  if (next === "published") Object.assign(patch, { approved_at: new Date().toISOString(), approved_by: email });
  if (next !== "published") Object.assign(patch, { pinned: false, pinned_at: null });
  const { error } = await sb.from("memories").update(patch).eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  await sb.from("audit_log").insert({ admin_email: email, action: `status:${next}`, memory_id: id });
  return Response.json({ ok: true, mediaPaths });
}
