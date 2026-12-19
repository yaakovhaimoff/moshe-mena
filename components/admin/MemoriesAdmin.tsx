"use client";

import { useCallback, useEffect, useState } from "react";
import { mapMemory } from "@/lib/data";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { TYPE_LABEL, type Memory, type MemoryStatus } from "@/lib/types";
import { MultiFileUpload, removeFile, type Bucket } from "./FileUpload";

const STATUS_LABEL: Record<MemoryStatus, string> = { pending: "ממתין לאישור", published: "מפורסם", hidden: "מוסתר" };
const bucketFor = (s: MemoryStatus): Bucket => (s === "published" ? "published" : "pending");

function Row({ m, email, onChanged }: { m: Memory; email: string; onChanged: () => void }) {
  const sb = supabaseBrowser();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: "", body: "", tags: "", era: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const bucket = bucketFor(m.status);

  const audit = (action: string) => sb.from("audit_log").insert({ admin_email: email, action, memory_id: m.id });

  async function setStatus(status: MemoryStatus) {
    setBusy(true);
    setErr(null);
    const r = await fetch(`/api/admin/memories/${m.id}/status`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    setBusy(false);
    if (!r.ok) return setErr((await r.json().catch(() => ({}))).error ?? "הפעולה נכשלה");
    onChanged();
  }

  async function del() {
    if (!confirm("למחוק לצמיתות את הזיכרון והקובץ שלו?")) return;
    setBusy(true);
    const r = await fetch(`/api/admin/memories/${m.id}`, { method: "DELETE" });
    setBusy(false);
    if (!r.ok) return setErr("המחיקה נכשלה");
    onChanged();
  }

  async function update(fields: Record<string, unknown>, action: string) {
    const { error } = await sb.from("memories").update(fields).eq("id", m.id);
    if (error) return setErr(error.message), false;
    await audit(action);
    return true;
  }

  async function togglePin() {
    if (await update({ pinned: !m.pinned, pinned_at: m.pinned ? null : new Date().toISOString() }, m.pinned ? "unpin" : "pin")) onChanged();
  }

  async function save() {
    const ok = await update(
      {
        title: draft.title.trim() || null,
        body: draft.body,
        body_original: m.bodyOriginal ?? (draft.body !== m.body ? m.body : null), // keep the first original
        tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean),
        era: draft.era.trim() || null,
      },
      "edit",
    );
    if (ok) {
      setEditing(false);
      onChanged();
    }
  }

  async function mediaChanged(paths: string[]) {
    const prev = (m.media ?? []).map((x) => x.path);
    if (await update({ media_paths: paths }, "media:set")) {
      for (const p of prev) if (!paths.includes(p)) await removeFile(bucket, p);
      onChanged();
    }
  }

  return (
    <article className="admin-row">
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 6 }}>
        <span className={`status-pill ${m.status}`}>{STATUS_LABEL[m.status]}</span>
        <span className="mem-type" style={{ margin: 0 }}>{TYPE_LABEL[m.type]}</span>
        {m.pinned && <span className="status-pill published">📌 מוצמד</span>}
        <span style={{ color: "var(--ink-soft)", fontSize: 14 }}>
          {m.authorName ?? "ללא שם"}{m.isAnonymous && " (מבקש אנונימיות)"} · {m.relationship || "ללא קשר מצוין"} · {m.createdAt}
        </span>
      </div>

      {editing ? (
        <div style={{ marginTop: 10 }}>
          <label className="field"><span>כותרת</span><input className="input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
          <label className="field"><span>טקסט</span><textarea className="textarea" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
          <label className="field"><span>תגיות <small>(מופרדות בפסיק)</small></span><input className="input" value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} /></label>
          <label className="field"><span>תקופה</span><input className="input" value={draft.era} onChange={(e) => setDraft({ ...draft, era: e.target.value })} /></label>
          <div className="admin-actions">
            <button className="btn btn-sm btn-primary" onClick={save}>שמירה</button>
            <button className="btn btn-sm" onClick={() => setEditing(false)}>ביטול</button>
          </div>
        </div>
      ) : (
        <>
          {m.title && <h3 style={{ fontSize: 22 }}>{m.title}</h3>}
          {m.body && <p style={{ margin: "4px 0", whiteSpace: "pre-line" }}>{m.body}</p>}
          {m.bodyOriginal && <small style={{ color: "var(--ink-soft)" }}>נערך. הטקסט המקורי נשמר.</small>}
          {m.tags.length > 0 && <div style={{ marginTop: 6, color: "var(--ink-soft)", fontSize: 14 }}>תגיות: {m.tags.join(", ")}{m.era ? ` · ${m.era}` : ""}</div>}
        </>
      )}

      <div style={{ marginTop: 12 }}>
        <span style={{ fontWeight: 700, display: "block", marginBottom: 6 }}>תמונות, שמע או וידאו</span>
        <MultiFileUpload bucket={bucket} folder={`m/${m.id}`} kinds={["image", "audio", "video"]} value={(m.media ?? []).map((x) => x.path)} label="הוספת קבצים" onChange={mediaChanged} />
      </div>

      {err && <p className="error" role="alert" style={{ marginTop: 10 }}>{err}</p>}

      {!editing && (
        <div className="admin-actions">
          {m.status !== "published" && <button className="btn btn-sm btn-sage" disabled={busy} onClick={() => setStatus("published")}>אישור</button>}
          {m.status !== "hidden" && <button className="btn btn-sm" disabled={busy} onClick={() => setStatus("hidden")}>הסתרה</button>}
          <button className="btn btn-sm" disabled={m.status !== "published"} onClick={togglePin}>{m.pinned ? "ביטול הצמדה" : "הצמדה לראש הערימה"}</button>
          <button className="btn btn-sm" onClick={() => { setDraft({ title: m.title ?? "", body: m.body, tags: m.tags.join(", "), era: m.era ?? "" }); setEditing(true); }}>עריכה ותגיות</button>
          <button className="btn btn-sm" style={{ color: "#a1281c" }} disabled={busy} onClick={del}>מחיקה</button>
        </div>
      )}
    </article>
  );
}

export function MemoriesAdmin({ email }: { email: string }) {
  const [items, setItems] = useState<Memory[] | null>(null);
  const [filter, setFilter] = useState<"all" | MemoryStatus>("pending");
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser().from("memories").select("*").order("created_at", { ascending: false });
    if (error) return setLoadErr(error.message);
    setItems((data ?? []).map((r) => mapMemory(r)));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (loadErr) return <p className="error">{loadErr}</p>;
  if (!items) return <p>טוענים…</p>;
  const shown = items.filter((m) => filter === "all" || m.status === filter);
  const count = (s: MemoryStatus) => items.filter((m) => m.status === s).length;

  return (
    <div>
      <div className="chips" role="group" aria-label="סינון לפי סטטוס" style={{ marginBottom: 20 }}>
        {(["pending", "published", "hidden", "all"] as const).map((s) => (
          <button key={s} className="chip" aria-pressed={filter === s} onClick={() => setFilter(s)}>
            {s === "all" ? `הכל (${items.length})` : `${STATUS_LABEL[s]} (${count(s)})`}
          </button>
        ))}
      </div>
      {shown.length === 0 && <p>אין כאן כלום כרגע.</p>}
      {shown.map((m) => (
        <Row key={m.id} m={m} email={email} onChanged={load} />
      ))}
    </div>
  );
}
