"use client";

import { useState } from "react";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { mockMemories } from "@/content/mock";
import { TYPE_LABEL, type Memory, type MemoryStatus } from "@/lib/types";

const STATUS_LABEL: Record<MemoryStatus, string> = {
  pending: "ממתין לאישור",
  published: "מפורסם",
  hidden: "מוסתר",
};

/**
 * MOCK admin. State lives in the browser only.
 * Real version: Supabase magic-link login + allowlist, server actions that
 * write to `memories` and `audit_log`. This route will be protected by middleware.
 */
export default function AdminPage() {
  const [tab, setTab] = useState<"memories" | "content">("memories");
  const [items, setItems] = useState<Memory[]>(mockMemories);
  const [filter, setFilter] = useState<"all" | MemoryStatus>("pending");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ title: "", body: "", tags: "", era: "" });

  const shown = items.filter((m) => filter === "all" || m.status === filter);
  const count = (s: MemoryStatus) => items.filter((m) => m.status === s).length;

  const patch = (id: string, p: Partial<Memory>) => setItems((xs) => xs.map((m) => (m.id === id ? { ...m, ...p } : m)));

  function startEdit(m: Memory) {
    setEditing(m.id);
    setDraft({ title: m.title ?? "", body: m.body, tags: m.tags.join(", "), era: m.era ?? "" });
  }
  function saveEdit(m: Memory) {
    patch(m.id, {
      title: draft.title,
      body: draft.body,
      bodyOriginal: m.bodyOriginal ?? m.body, // keep the original text
      tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean),
      era: draft.era || undefined,
    });
    setEditing(null);
  }

  return (
    <main className="container" style={{ paddingBlock: 40 }}>
      <h1 style={{ fontSize: 38, marginBottom: 14 }}>ניהול האתר</h1>

      <div className="toggle" role="tablist" aria-label="אזורי ניהול" style={{ marginBottom: 24 }}>
        <button role="tab" aria-selected={tab === "memories"} aria-pressed={tab === "memories"} onClick={() => setTab("memories")}>
          זיכרונות
        </button>
        <button role="tab" aria-selected={tab === "content"} aria-pressed={tab === "content"} onClick={() => setTab("content")}>
          תוכן העמוד
        </button>
      </div>

      {tab === "content" ? (
        <ContentEditor />
      ) : (
      <>
      <p className="section-sub">
        תצוגת דוגמה: ההתחברות והשמירה בשרת יחוברו בשלב הבא. הפעולות כאן נשמרות רק בדפדפן.
      </p>

      <div className="chips" role="group" aria-label="סינון לפי סטטוס" style={{ marginBottom: 20 }}>
        {(["pending", "published", "hidden", "all"] as const).map((s) => (
          <button key={s} className="chip" aria-pressed={filter === s} onClick={() => setFilter(s)}>
            {s === "all" ? `הכל (${items.length})` : `${STATUS_LABEL[s]} (${count(s)})`}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p>אין כאן כלום כרגע.</p>}

      {shown.map((m) => (
        <article key={m.id} className="admin-row">
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 6 }}>
            <span className={`status-pill ${m.status}`}>{STATUS_LABEL[m.status]}</span>
            <span className="mem-type" style={{ margin: 0 }}>
              {TYPE_LABEL[m.type]}
            </span>
            {m.pinned && <span className="status-pill published">📌 מוצמד</span>}
            <span style={{ color: "var(--ink-soft)", fontSize: 14 }}>
              {m.authorName ?? "ללא שם"}
              {m.isAnonymous && " (מבקש אנונימיות)"} · {m.relationship} · {m.createdAt}
            </span>
          </div>

          {editing === m.id ? (
            <div style={{ marginTop: 10 }}>
              <label className="field">
                <span>כותרת</span>
                <input className="input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </label>
              <label className="field">
                <span>טקסט</span>
                <textarea className="textarea" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
              </label>
              <label className="field">
                <span>
                  תגיות <small>(מופרדות בפסיק)</small>
                </span>
                <input className="input" value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} />
              </label>
              <label className="field">
                <span>תקופה</span>
                <input className="input" value={draft.era} onChange={(e) => setDraft({ ...draft, era: e.target.value })} />
              </label>
              <div className="admin-actions">
                <button className="btn btn-sm btn-primary" onClick={() => saveEdit(m)}>
                  שמירה
                </button>
                <button className="btn btn-sm" onClick={() => setEditing(null)}>
                  ביטול
                </button>
              </div>
            </div>
          ) : (
            <>
              {m.title && <h3 style={{ fontSize: 22 }}>{m.title}</h3>}
              <p style={{ margin: "4px 0", whiteSpace: "pre-line" }}>{m.body}</p>
              {m.bodyOriginal && <small style={{ color: "var(--ink-soft)" }}>נערך. הטקסט המקורי נשמר.</small>}
              {m.tags.length > 0 && <div style={{ marginTop: 6, color: "var(--ink-soft)", fontSize: 14 }}>תגיות: {m.tags.join(", ")}</div>}

              <div className="admin-actions">
                {m.status !== "published" && (
                  <button className="btn btn-sm btn-sage" onClick={() => patch(m.id, { status: "published" })}>
                    אישור
                  </button>
                )}
                {m.status !== "hidden" && (
                  <button className="btn btn-sm" onClick={() => patch(m.id, { status: "hidden", pinned: false })}>
                    הסתרה
                  </button>
                )}
                <button
                  className="btn btn-sm"
                  disabled={m.status !== "published"}
                  onClick={() => patch(m.id, { pinned: !m.pinned })}
                >
                  {m.pinned ? "ביטול הצמדה" : "הצמדה לראש הערימה"}
                </button>
                <button className="btn btn-sm" onClick={() => startEdit(m)}>
                  עריכה ותגיות
                </button>
                <button
                  className="btn btn-sm"
                  style={{ color: "#a1281c" }}
                  onClick={() => confirm("למחוק לצמיתות?") && setItems((xs) => xs.filter((x) => x.id !== m.id))}
                >
                  מחיקה
                </button>
              </div>
            </>
          )}
        </article>
      ))}
      </>
      )}
    </main>
  );
}
