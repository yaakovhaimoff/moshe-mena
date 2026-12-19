import { z } from "zod";
import { MAX_FILES } from "@/lib/media";
import { checkSubmission, kindsOfPaths } from "@/lib/submission-schema";
import { clientHash } from "@/lib/server/visitor";
import { supabaseService } from "@/lib/supabase/server";

const pathSchema = z.string().regex(/^incoming\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/);
const extra = z.object({
  mediaPaths: z.array(pathSchema).max(MAX_FILES),
  website: z.string().max(0).optional(), // honeypot: real people leave it empty
});

/** Visitor submits a memory. Always lands as `pending`. */
export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const ex = extra.safeParse(json);
  if (!ex.success) return Response.json({ error: "bad request" }, { status: 400 });
  const { mediaPaths } = ex.data;
  if (new Set(mediaPaths).size !== mediaPaths.length) return Response.json({ error: "bad request" }, { status: 400 });
  const parsed = checkSubmission(json, kindsOfPaths(mediaPaths));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "bad request" }, { status: 400 });
  const v = parsed.data;

  const sb = supabaseService();
  const { data: settings } = await sb.from("site_settings").select("submissions_open").eq("id", 1).single();
  if (settings && !settings.submissions_open) return Response.json({ error: "ההוספה סגורה כרגע" }, { status: 403 });

  const hash = clientHash(req); // stored with the memory so you can spot a spammer in the database

  // every file must really exist in `pending` (uploaded via URLs we issued)
  if (mediaPaths.length) {
    const checks = await Promise.all(
      mediaPaths.map(async (p) => {
        const name = p.slice("incoming/".length);
        const { data } = await sb.storage.from("pending").list("incoming", { search: name, limit: 1 });
        return !!data?.some((f) => f.name === name);
      }),
    );
    if (!checks.every(Boolean)) return Response.json({ error: "הקובץ לא נמצא" }, { status: 400 });
  }

  const { error } = await sb.from("memories").insert({
    status: "pending",
    type: v.type,
    title: v.title || null,
    body: v.body,
    author_name: v.isAnonymous ? v.name || null : v.name,
    relationship: v.relationship,
    is_anonymous: v.isAnonymous,
    media_paths: mediaPaths,
    client_hash: hash,
  });
  if (error) return Response.json({ error: "לא הצלחנו לשמור. נסו שוב." }, { status: 500 });
  return Response.json({ ok: true, status: "pending" });
}
