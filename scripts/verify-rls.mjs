// Run: node --env-file=.env.local scripts/verify-rls.mjs
// Probes the live project AS A VISITOR (anon key) and checks the security rules hold.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) { console.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"); process.exit(1); }

const H = { apikey: key, ...(key.startsWith("sb_") ? {} : { Authorization: `Bearer ${key}` }), "Content-Type": "application/json" };
const rest = (path, init = {}) => fetch(`${url}/rest/v1/${path}`, { headers: H, ...init });
let failed = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`); if (!ok) failed++; };

// reads that SHOULD work
for (const t of ["public_memories", "public_settings", "site_content", "family_members"]) {
  const r = await rest(`${t}?select=*&limit=1`);
  check(`visitor can read ${t}`, r.ok, `HTTP ${r.status}`);
}
// reads that must be BLOCKED (error, or at minimum no rows)
for (const t of ["memories", "site_settings", "admins", "audit_log"]) {
  const r = await rest(`${t}?select=*&limit=1`);
  const body = r.ok ? await r.json() : null;
  check(`visitor cannot read ${t}`, !r.ok || (Array.isArray(body) && body.length === 0), `HTTP ${r.status}`);
}
// writes that must be BLOCKED
const ins = await rest("memories", { method: "POST", body: JSON.stringify({ type: "story", body: "x", relationship: "x", author_name: "x" }) });
check("visitor cannot insert a memory directly", !ins.ok, `HTTP ${ins.status}`);
const upd = await rest("site_content?id=eq.1", { method: "PATCH", body: JSON.stringify({ content: { hacked: true } }) });
check("visitor cannot edit site content", !upd.ok || (await upd.text()) === "" , `HTTP ${upd.status}`);
const adm = await rest("admins", { method: "POST", body: JSON.stringify({ email: "evil@example.com" }) });
check("visitor cannot add an admin", !adm.ok, `HTTP ${adm.status}`);
// storage
const list = await fetch(`${url}/storage/v1/object/list/pending`, { method: "POST", headers: H, body: JSON.stringify({ prefix: "", limit: 1 }) });
const lb = list.ok ? await list.json() : null;
check("visitor cannot list the private `pending` bucket", !list.ok || (Array.isArray(lb) && lb.length === 0), `HTTP ${list.status}`);
const up = await fetch(`${url}/storage/v1/object/pending/evil.txt`, { method: "POST", headers: { ...H, "Content-Type": "text/plain" }, body: "x" });
check("visitor cannot upload straight into `pending`", !up.ok, `HTTP ${up.status}`);

console.log(failed ? `\n${failed} check(s) FAILED. Do not go live.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);
