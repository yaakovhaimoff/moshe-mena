"use client";

import { useEffect, useRef, useState } from "react";
import { defaultContent, loadContent, resetContent, saveContent, type SiteContent, type StickerTone } from "@/lib/content";

type Row<T> = T & { id: number };

const TONES: { value: StickerTone; label: string }[] = [
  { value: "terracotta", label: "ורוד" },
  { value: "sage", label: "ירוק" },
  { value: "mustard", label: "צהוב" },
];

function move<T>(list: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

function RowTools({ i, n, onMove, onRemove }: { i: number; n: number; onMove: (d: -1 | 1) => void; onRemove: () => void }) {
  return (
    <div className="admin-actions" style={{ marginTop: 0, flexWrap: "nowrap" }}>
      <button type="button" className="btn btn-sm" onClick={() => onMove(-1)} disabled={i === 0} aria-label="הזזה למעלה">
        ↑
      </button>
      <button type="button" className="btn btn-sm" onClick={() => onMove(1)} disabled={i === n - 1} aria-label="הזזה למטה">
        ↓
      </button>
      <button type="button" className="btn btn-sm" style={{ color: "#a1281c" }} onClick={onRemove} aria-label="מחיקה">
        ✕
      </button>
    </div>
  );
}

export function ContentEditor() {
  const nextId = useRef(1);
  const mk = <T,>(v: T): Row<T> => ({ ...v, id: nextId.current++ }) as Row<T>;

  const [ready, setReady] = useState(false);
  const [text, setText] = useState({ fullName: "", tagline: "", quote: "", portraitUrl: "", familyMessageTitle: "", familyMessage: "" });
  const [bio, setBio] = useState<Row<{ text: string }>[]>([]);
  const [stickers, setStickers] = useState<Row<{ text: string; tone: StickerTone }>[]>([]);
  const [saved, setSaved] = useState(false);

  function hydrate(c: SiteContent) {
    const { bio: b, stickers: s, ...rest } = c;
    setText(rest);
    setBio(b.map((t) => mk({ text: t })));
    setStickers(s.map((x) => mk(x)));
  }

  useEffect(() => {
    hydrate(loadContent());
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onSave() {
    saveContent({
      ...text,
      bio: bio.map((b) => b.text.trim()).filter(Boolean),
      stickers: stickers.map((s) => ({ text: s.text.trim(), tone: s.tone })).filter((s) => s.text),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  function onReset() {
    if (!confirm("להחזיר את כל הטקסטים לברירת המחדל?")) return;
    resetContent();
    hydrate(defaultContent);
  }

  if (!ready) return null;
  const set = (k: keyof typeof text) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setText({ ...text, [k]: e.target.value });

  return (
    <div>
      <p className="section-sub">
        כל מה שמופיע כאן משתנה בעמוד הראשי. בשלב הזה השינויים נשמרים רק בדפדפן הזה, ויעברו לשרת כשנחבר את מסד הנתונים.
      </p>

      <div className="admin-row">
        <h2 style={{ fontSize: 24, marginBottom: 12 }}>כותרת ראשית</h2>
        <label className="field">
          <span>שם</span>
          <input className="input" value={text.fullName} onChange={set("fullName")} />
        </label>
        <label className="field">
          <span>משפט מתחת לשם</span>
          <input className="input" value={text.tagline} onChange={set("tagline")} />
        </label>
        <label className="field" style={{ marginBottom: 0 }}>
          <span>
            קישור לתמונה <small>(בהמשך תהיה העלאה ישירה. ריק = מסגרת מאויירת)</small>
          </span>
          <input className="input" dir="ltr" value={text.portraitUrl} onChange={set("portraitUrl")} placeholder="https://…" />
        </label>
      </div>

      <div className="admin-row">
        <h2 style={{ fontSize: 24, marginBottom: 12 }}>הסיפור שלו (פסקאות)</h2>
        {bio.map((b, i) => (
          <div key={b.id} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 12 }}>
            <textarea
              className="textarea"
              style={{ minHeight: 96 }}
              value={b.text}
              aria-label={`פסקה ${i + 1}`}
              onChange={(e) => setBio(bio.map((x) => (x.id === b.id ? { ...x, text: e.target.value } : x)))}
            />
            <RowTools i={i} n={bio.length} onMove={(d) => setBio(move(bio, i, d))} onRemove={() => setBio(bio.filter((x) => x.id !== b.id))} />
          </div>
        ))}
        <button type="button" className="btn btn-sm" onClick={() => setBio([...bio, mk({ text: "" })])}>
          + פסקה
        </button>
      </div>

      <div className="admin-row">
        <h2 style={{ fontSize: 24, marginBottom: 12 }}>משפט או ציטוט שלו</h2>
        <label className="field" style={{ marginBottom: 0 }}>
          <span>
            הציטוט <small>(ריק = יופיע מקום ריק עם הערה עדינה)</small>
          </span>
          <textarea className="textarea" style={{ minHeight: 80 }} value={text.quote} onChange={set("quote")} />
        </label>
      </div>

      <div className="admin-row">
        <h2 style={{ fontSize: 24, marginBottom: 12 }}>הסטיקרים (&quot;קצת עליו&quot;)</h2>
        {stickers.map((s, i) => (
          <div key={s.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
            <input
              className="input"
              style={{ flex: "1 1 220px", width: "auto" }}
              value={s.text}
              aria-label={`סטיקר ${i + 1}`}
              onChange={(e) => setStickers(stickers.map((x) => (x.id === s.id ? { ...x, text: e.target.value } : x)))}
            />
            <select
              className="select"
              style={{ width: 110 }}
              value={s.tone}
              aria-label="צבע"
              onChange={(e) => setStickers(stickers.map((x) => (x.id === s.id ? { ...x, tone: e.target.value as StickerTone } : x)))}
            >
              {TONES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <RowTools i={i} n={stickers.length} onMove={(d) => setStickers(move(stickers, i, d))} onRemove={() => setStickers(stickers.filter((x) => x.id !== s.id))} />
          </div>
        ))}
        <button type="button" className="btn btn-sm" onClick={() => setStickers([...stickers, mk({ text: "", tone: "mustard" as StickerTone })])}>
          + סטיקר
        </button>
      </div>

      <div className="admin-row">
        <h2 style={{ fontSize: 24, marginBottom: 12 }}>פתק משפחתי (במקום מי שעוד לא כתב)</h2>
        <label className="field">
          <span>כותרת</span>
          <input className="input" value={text.familyMessageTitle} onChange={set("familyMessageTitle")} />
        </label>
        <label className="field" style={{ marginBottom: 0 }}>
          <span>טקסט</span>
          <textarea className="textarea" style={{ minHeight: 80 }} value={text.familyMessage} onChange={set("familyMessage")} />
        </label>
      </div>

      <div className="admin-actions" style={{ position: "sticky", bottom: 12, background: "var(--paper)", padding: "10px 0", alignItems: "center" }}>
        <button type="button" className="btn btn-primary" onClick={onSave}>
          שמירה
        </button>
        <a className="btn" href="/" target="_blank" rel="noreferrer">
          צפייה באתר ↗
        </a>
        <button type="button" className="btn" onClick={onReset}>
          איפוס לברירת מחדל
        </button>
        <span role="status" style={{ fontWeight: 700, color: "var(--sage-d)" }}>
          {saved ? "נשמר ✓" : ""}
        </span>
      </div>
    </div>
  );
}
