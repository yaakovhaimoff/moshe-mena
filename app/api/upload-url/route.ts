import { randomUUID } from "node:crypto";
import { z } from "zod";
import { EXT_BY_TYPE, kindOf, MAX_BYTES } from "@/lib/media";
import { supabaseService } from "@/lib/supabase/server";

const bodySchema = z.object({ contentType: z.string(), size: z.number().int().positive() });

/** Visitor asks permission to upload ONE file into the private `pending` bucket. */
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad request" }, { status: 400 });
  const { contentType, size } = parsed.data;

  const kind = kindOf(contentType);
  const ext = EXT_BY_TYPE[contentType];
  if (!kind || !ext) return Response.json({ error: "סוג הקובץ לא נתמך" }, { status: 400 });
  if (size > MAX_BYTES[kind]) return Response.json({ error: "הקובץ גדול מדי" }, { status: 400 });

  const sb = supabaseService();
  const { data: settings } = await sb.from("site_settings").select("submissions_open").eq("id", 1).single();
  if (settings && !settings.submissions_open) return Response.json({ error: "ההוספה סגורה כרגע" }, { status: 403 });

  const path = `incoming/${randomUUID()}.${ext}`;
  const { data, error } = await sb.storage.from("pending").createSignedUploadUrl(path);
  if (error || !data) return Response.json({ error: "לא הצלחנו להכין את ההעלאה" }, { status: 500 });
  return Response.json({ path, token: data.token });
}
