"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import { Doodle } from "@/components/illustrations";
import { submitMemory, validateSubmission } from "@/lib/api";
import { compressImage, LIMITS } from "@/lib/image-compress";
import { MAX_FILES } from "@/lib/media";
import { TYPE_LABEL, type MemoryType } from "@/lib/types";

const TYPES: MemoryType[] = ["story", "message", "photo", "media"];

export function SubmitModal({ onClose }: { onClose: () => void }) {
  const [type, setType] = useState<MemoryType>("story");
  const [anon, setAnon] = useState(false);
  const [name, setName] = useState("");
  const [rel, setRel] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [done, setDone] = useState(false);

  const previews = useMemo(() => files.map((f) => (f.type.startsWith("image/") ? URL.createObjectURL(f) : null)), [files]);
  useEffect(() => () => previews.forEach((u) => u && URL.revokeObjectURL(u)), [previews]);

  const wantsFile = type === "photo" || type === "media";
  const needsText = type === "story" || type === "message";
  const accept = type === "photo" ? "image/*" : type === "media" ? "video/*,audio/*" : "image/*";

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    let problem: string | null = null;
    const added: File[] = [];
    for (const f of picked) {
      const isImage = f.type.startsWith("image/");
      const ok = type === "photo" ? isImage : type === "media" ? !isImage : true;
      if (!ok) { problem = type === "photo" ? "כאן אפשר להוסיף תמונות בלבד" : "כאן אפשר להוסיף שמע או וידאו בלבד"; continue; }
      const max = isImage ? LIMITS.imageBytes : LIMITS.mediaBytes;
      if (f.size > max) { problem = `הקובץ ${f.name} גדול מדי (עד ${Math.round(max / 1024 / 1024)}MB)`; continue; }
      added.push(isImage ? await compressImage(f) : f);
    }
    const room = MAX_FILES - files.length;
    if (added.length > room) problem = `אפשר להוסיף עד ${MAX_FILES} קבצים`;
    setFiles((cur) => [...cur, ...added].slice(0, MAX_FILES));
    setError(problem);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const v = validateSubmission({ name, relationship: rel, isAnonymous: anon, type, title, body, files });
    if (!v.ok) {
      setError(v.error);
      return;
    }
    setBusy(true);
    try {
      await submitMemory({ ...v.data, files, website });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "משהו השתבש בשליחה. נסו שוב בעוד רגע.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Modal label="תודה" onClose={onClose}>
        <div className="thanks">
          <Doodle kind="heart" size={56} color="#e5b3a3" />
          <h2 style={{ marginTop: 10 }}>תודה ששיתפתם</h2>
          <p>
            הזיכרון שלכם התקבל ויופיע בלוח ברגע שהמשפחה תאשר אותו. זה לוקח בדרך כלל יום או יומיים.
          </p>
          <p className="hand" style={{ fontSize: 22 }}>
            כל מילה כזאת מחזיקה אותו קרוב.
          </p>
          <button className="btn btn-primary" onClick={onClose} style={{ marginTop: 8 }}>
            חזרה לאתר
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal label="הוספת זיכרון" onClose={onClose}>
      <h2>הוסיפו זיכרון</h2>
      <p style={{ margin: "0 0 20px", paddingInlineStart: 50, color: "var(--ink-soft)" }}>
        שלושים שניות, בלי הרשמה. הזיכרון יופיע אחרי שהמשפחה תאשר.
      </p>

      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <span>סוג הזיכרון</span>
          <div className="type-grid" role="group" aria-label="סוג הזיכרון">
            {TYPES.map((t) => (
              <button
                type="button"
                key={t}
                className="type-opt"
                aria-pressed={type === t}
                onClick={() => {
                  setType(t);
                  setFiles((cur) => cur.filter((f) => (t === "photo" ? f.type.startsWith("image/") : t === "media" ? !f.type.startsWith("image/") : true)));
                }}
              >
                {TYPE_LABEL[t]}
              </button>
            ))}
          </div>
        </div>

        <label className="check">
          <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} />
          שיתוף אנונימי / חסוי
        </label>

        <label className="field">
          <span>
            שם {anon && <small>(לא חובה כשמשתפים באופן אנונימי)</small>}
          </span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={anon} autoComplete="name" />
        </label>

        <label className="field">
          <span>
            איך הכרתם אותו? <small>(לא חובה. למשל: חבר מהצבא, שכן, בן משפחה)</small>
          </span>
          <input className="input" value={rel} onChange={(e) => setRel(e.target.value)} />
        </label>

        <label className="field">
          <span>
            כותרת קצרה <small>(לא חובה)</small>
          </span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />
        </label>

        <label className="field">
          <span>
            {type === "message" ? "ההודעה" : type === "story" ? "הסיפור" : "כמה מילים"}{" "}
            {needsText ? <small>(חובה)</small> : <small>(לא חובה)</small>}
          </span>
          <textarea className="textarea" value={body} onChange={(e) => setBody(e.target.value)} />
        </label>

        <div className="field">
          <span>
            {type === "media" ? "קבצי שמע או וידאו" : "תמונות"}{" "}
            {wantsFile ? <small>(חובה, אפשר כמה)</small> : <small>(לא חובה, אפשר כמה)</small>}
          </span>
          <input
            className="input" type="file" accept={accept} multiple onChange={onPick}
            disabled={files.length >= MAX_FILES} style={{ paddingTop: 10 }}
          />
          <small>תמונות מוקטנות אוטומטית. שמע ווידאו עד 50MB. עד {MAX_FILES} קבצים, ואפשר להחליק ביניהם בלוח.</small>
          {files.length > 0 && (
            <div className="upload-list">
              {files.map((f, k) => (
                <div className="upload-preview" key={f.name + f.size + k}>
                  {previews[k] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previews[k]!} alt="תצוגה מקדימה" />
                  )}
                  <span>
                    {f.name} · {(f.size / 1024).toFixed(0)}KB
                  </span>
                  <button type="button" className="btn btn-sm" onClick={() => setFiles((cur) => cur.filter((_, j) => j !== k))} style={{ marginInlineStart: "auto" }}>
                    הסרה
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <input
          type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1} autoComplete="off" aria-hidden="true"
          style={{ position: "absolute", insetInlineStart: -9999, width: 1, height: 1, opacity: 0 }}
        />

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: "100%" }}>
          {busy ? "שולחים…" : "שליחה"}
        </button>
      </form>
    </Modal>
  );
}
