// Run: npx tsx --env-file=.env.local scripts/seed.mts
// - creates the admin sign-in user(s) listed in `admins` (self-signup is disabled)
// - loads the family tree (real names) and SAMPLE memories (tagged "דוגמה") if the tables are empty
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";
import { mockFamily, mockMemories, mockTree } from "../content/mock";
import type { TreeNode } from "../lib/types";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false }, realtime: { transport: WebSocket as never } });

// 1) admin auth users
const { data: admins } = await sb.from("admins").select("email");
for (const { email } of admins ?? []) {
  const { error } = await sb.auth.admin.createUser({ email, email_confirm: true });
  console.log(error ? (/already|registered/i.test(error.message) ? `admin user exists: ${email}` : `admin user ERROR: ${error.message}`) : `admin user created: ${email}`);
}

// 2) family
const { count: famCount } = await sb.from("family_members").select("id", { count: "exact", head: true });
if (!famCount) {
  const ids = new Map(mockFamily.map((m) => [m.id, randomUUID()]));
  const rel = new Map<string, { parent: string | null; partner: string | null; sort: number }>();
  let sort = 0;
  const walk = (n: TreeNode, parentPrimary: string | null) => {
    const [primary, ...partners] = n.members;
    if (primary) {
      rel.set(primary, { parent: parentPrimary, partner: null, sort: sort++ });
      partners.forEach((p) => rel.set(p, { parent: null, partner: primary, sort: sort++ }));
    }
    (n.children ?? []).forEach((c) => walk(c, primary ?? null));
  };
  walk(mockTree, null);
  const rows = mockFamily.map((m) => ({
    id: ids.get(m.id), name: m.name, relation_label: m.relation, letter: m.letter ?? null, photo_caption: null,
    honoree: !!m.honoree, tint: m.tint,
    parent_id: rel.get(m.id)?.parent ? ids.get(rel.get(m.id)!.parent!) : null,
    partner_of: rel.get(m.id)?.partner ? ids.get(rel.get(m.id)!.partner!) : null,
    sort_order: rel.get(m.id)?.sort ?? 0,
  }));
  // parents first so the foreign keys resolve
  const { error } = await sb.from("family_members").insert(rows.map((r) => ({ ...r, parent_id: null, partner_of: null })));
  if (error) throw error;
  for (const r of rows) await sb.from("family_members").update({ parent_id: r.parent_id, partner_of: r.partner_of }).eq("id", r.id);
  console.log(`family: ${rows.length} members`);
} else console.log("family: already has data, skipped");

// 3) sample memories
const { count: memCount } = await sb.from("memories").select("id", { count: "exact", head: true });
if (!memCount) {
  const rows = mockMemories.map((m) => ({
    status: m.status, type: m.type, title: m.title ?? null, body: m.body, author_name: m.authorName ?? null,
    relationship: m.relationship, is_anonymous: m.isAnonymous, tags: [...m.tags, "דוגמה"], era: m.era ?? null,
    pinned: m.pinned, pinned_at: m.pinned ? new Date().toISOString() : null, created_at: new Date(m.createdAt).toISOString(),
    approved_at: m.status === "published" ? new Date().toISOString() : null,
  }));
  const { error } = await sb.from("memories").insert(rows);
  if (error) throw error;
  console.log(`memories: ${rows.length} sample rows (tag "דוגמה")`);
} else console.log("memories: already has data, skipped");
