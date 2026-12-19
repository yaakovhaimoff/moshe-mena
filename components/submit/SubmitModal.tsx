"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/Modal";
import { Doodle } from "@/components/illustrations";
import { submissionSchema, submitMemory } from "@/lib/api";
import { compressImage, LIMITS } from "@/lib/image-compress";
import { TYPE_LABEL, type MemoryType } from "@/lib/types";

const TYPES: MemoryType[] = ["story", "message", "photo", "media"];

export function SubmitModal({ onClose }: { onClose: () => void }) {
  const [type, setType] = useState<MemoryType>("story");
  const [anon, setAnon] = useState(false);
  const [name, setName] = useState("");
  const [rel, setRel] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const wantsFile = type === "photo" || type === "media";
  const accept = type === "photo" ? "image/*" : type === "media" ? "video/*,audio/*" : "image/*";

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const isImage = f.type.startsWith("image/");
    const max = isImage ? LIMITS.imageBytes : LIMITS.mediaBytes;
    if (f.size > max) {
      setError(`הקובץ גדול מדי (עד ${Math.round(max / 1024 / 1024)}MB)`);
      return;
    }
    setError(null);
    setFile(isImage ? await compressImage(f) : f);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = submissionSchema.safeParse({ name, relationship: rel, isAnonymous: anon, type, title, body });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "משהו חסר בטופס");
      return;
    }
    if (wantsFile && !file) {
      setError(type === "photo" ? "הוסיפו תמונה, או החליפו לסוג 'סיפור'" : "הוסיפו קובץ שמע או וידאו");
      return;
    }
    setBusy(true);
    try {
      await submitMemory({ ...parsed.data, file });
      setDone(true);
    } catch {
      setError("משהו השתבש בשליחה. נסו שוב בעוד רגע.");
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
                  setFile(null);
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
            איך הכרתם אותו? <small>(למשל: חבר מהצבא, שכן, בן משפחה)</small>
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
          <span>הסיפור, ההודעה או כמה מילים</span>
          <textarea className="textarea" value={body} onChange={(e) => setBody(e.target.value)} />
        </label>

        {(wantsFile || type === "story" || type === "message") && (
          <div className="field">
            <span>
              {type === "media" ? "קובץ שמע או וידאו" : type === "photo" ? "תמונה" : "צילום מסך או תמונה"}{" "}
              {!wantsFile && <small>(לא חובה)</small>}
            </span>
            <input className="input" type="file" accept={accept} onChange={onPick} style={{ paddingTop: 10 }} />
            <small>תמונות מוקטנות אוטומטית. קבצי שמע ווידאו עד 50MB.</small>
            {file && (
              <div className="upload-preview">
                {previewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previewUrl} alt="תצוגה מקדימה" />
                )}
                <span>
                  {file.name} · {(file.size / 1024).toFixed(0)}KB
                </span>
                <button type="button" className="btn btn-sm" onClick={() => setFile(null)} style={{ marginInlineStart: "auto" }}>
                  הסרה
                </button>
              </div>
            )}
          </div>
        )}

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
