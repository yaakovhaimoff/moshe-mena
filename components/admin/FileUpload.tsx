"use client";

import { useEffect, useRef, useState } from "react";
import { compressImage } from "@/lib/image-compress";
import { EXT_BY_TYPE, kindOf, kindOfPath, MAX_BYTES, MAX_FILES, publicUrl } from "@/lib/media";
import { supabaseBrowser } from "@/lib/supabase/browser";

type Kind = "image" | "audio" | "video";
export type Bucket = "published" | "pending";

export async function removeFile(bucket: Bucket, path?: string | null) {
  if (path) await supabaseBrowser().storage.from(bucket).remove([path]);
}

/** Resolves a displayable URL for a stored file (public URL, or a short-lived signed URL for the private bucket). */
export function useFileUrl(bucket: Bucket, path?: string | null) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let alive = true;
    setUrl(undefined);
    if (!path) return;
    if (bucket === "published") setUrl(publicUrl(path));
    else supabaseBrowser().storage.from("pending").createSignedUrl(path, 3600).then(({ data }) => alive && setUrl(data?.signedUrl));
    return () => {
      alive = false;
    };
  }, [bucket, path]);
  return url;
}

const accepts = (kinds: Kind[]) => kinds.map((k) => (k === "image" ? "image/*" : k === "audio" ? "audio/*" : "video/*")).join(",");

/** Validates, compresses (images) and uploads one file. Returns the stored path, or a message to show. */
async function uploadOne(bucket: Bucket, folder: string, raw: File, kinds: Kind[]): Promise<{ path: string; kind: Kind } | { error: string }> {
  const k0 = kindOf(raw.type);
  if (!k0 || !kinds.includes(k0) || !EXT_BY_TYPE[raw.type]) return { error: "סוג הקובץ לא נתמך כאן" };
  const file = k0 === "image" ? await compressImage(raw) : raw;
  const kind = kindOf(file.type) ?? k0;
  if (file.size > MAX_BYTES[kind]) return { error: `הקובץ גדול מדי (עד ${Math.round(MAX_BYTES[kind] / 1048576)}MB)` };
  const path = `${folder}/${crypto.randomUUID()}.${EXT_BY_TYPE[file.type]}`;
  const { error } = await supabaseBrowser().storage.from(bucket).upload(path, file, { contentType: file.type });
  if (error) return { error: "ההעלאה נכשלה: " + error.message };
  return { path, kind };
}

const EXT_KIND = kindOfPath;

export function MediaPreview({ url, path, small }: { url?: string; path: string; small?: boolean }) {
  if (!url) return <span style={{ color: "var(--ink-soft)" }}>טוען תצוגה…</span>;
  const kind = EXT_KIND(path);
  if (kind === "audio") return <audio controls src={url} style={{ width: "100%", maxWidth: 360 }} />;
  if (kind === "video") return <video controls src={url} style={{ width: "100%", maxWidth: small ? 240 : 360, border: "2px solid var(--line)" }} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" style={{ width: small ? 120 : 200, maxHeight: 220, objectFit: "cover", border: "2px solid var(--line)" }} />;
}

/**
 * Real upload into a Supabase bucket (never a link). Images are compressed first.
 * It deletes only files it uploaded itself in this session when replaced or removed;
 * the parent decides when to delete the ORIGINAL file (after a successful save).
 */
export function FileUpload({
  bucket,
  folder,
  value,
  kinds,
  onChange,
  label = "העלאת קובץ",
}: {
  bucket: Bucket;
  folder: string;
  value?: string | null;
  kinds: Kind[];
  onChange: (path: string | null, kind?: Kind) => void;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const mine = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const url = useFileUrl(bucket, value);

  const accept = accepts(kinds);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.files?.[0];
    e.target.value = "";
    if (!raw) return;
    setErr(null);
    setBusy(true);
    try {
      const r = await uploadOne(bucket, folder, raw, kinds);
      if ("error" in r) return setErr(r.error);
      if (mine.current) await removeFile(bucket, mine.current);
      mine.current = r.path;
      onChange(r.path, r.kind);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (mine.current) {
      await removeFile(bucket, mine.current);
      mine.current = null;
    }
    onChange(null);
  }

  return (
    <div>
      {value && (
        <div style={{ marginBottom: 10 }}>
          <MediaPreview url={url} path={value} />
        </div>
      )}
      <div className="admin-actions" style={{ marginTop: 0 }}>
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "מעלה…" : value ? "החלפה" : label}
        </button>
        {value && (
          <button type="button" className="btn btn-sm" style={{ color: "#a1281c" }} disabled={busy} onClick={remove}>
            הסרה
          </button>
        )}
        <input ref={input} type="file" accept={accept} onChange={pick} hidden />
      </div>
      {err && (
        <p className="error" role="alert" style={{ margin: "8px 0 0" }}>
          {err}
        </p>
      )}
    </div>
  );
}

/**
 * Several files in order (first = cover). New uploads are appended; each item can be removed.
 * Like FileUpload, it only deletes files uploaded in this session; the parent deletes the originals after saving.
 */
export function MultiFileUpload({
  bucket,
  folder,
  value,
  kinds,
  onChange,
  label = "הוספת קבצים",
  max = MAX_FILES,
}: {
  bucket: Bucket;
  folder: string;
  value: string[];
  kinds: Kind[];
  onChange: (paths: string[]) => void;
  label?: string;
  max?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const mine = useRef(new Set<string>());
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    setErr(null);
    setBusy(true);
    const errors: string[] = [];
    try {
      const next = [...latest.current];
      for (const raw of picked) {
        if (next.length >= max) {
          errors.push(`אפשר עד ${max} קבצים`);
          break;
        }
        const r = await uploadOne(bucket, folder, raw, kinds);
        if ("error" in r) errors.push(`${raw.name}: ${r.error}`);
        else {
          mine.current.add(r.path);
          next.push(r.path);
        }
      }
      if (next.length !== latest.current.length) onChange(next);
      if (errors.length) setErr(errors.join(" · "));
    } finally {
      setBusy(false);
    }
  }

  async function removeAt(i: number) {
    const path = value[i];
    if (mine.current.delete(path)) await removeFile(bucket, path);
    onChange(value.filter((_, j) => j !== i));
  }

  function move(i: number, to: number) {
    const next = [...value];
    [next[i], next[to]] = [next[to], next[i]];
    onChange(next);
  }

  return (
    <div>
      {value.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 10 }}>
          {value.map((p, i) => (
            <MultiItem key={p} bucket={bucket} path={p} index={i} count={value.length} busy={busy} onRemove={() => removeAt(i)} onMove={(to) => move(i, to)} />
          ))}
        </div>
      )}
      <div className="admin-actions" style={{ marginTop: 0 }}>
        <button type="button" className="btn btn-sm" disabled={busy || value.length >= max} onClick={() => input.current?.click()}>
          {busy ? "מעלה…" : label}
        </button>
        <small style={{ color: "var(--ink-soft)" }}>{value.length} מתוך {max}</small>
        <input ref={input} type="file" accept={accepts(kinds)} multiple onChange={pick} hidden />
      </div>
      {err && (
        <p className="error" role="alert" style={{ margin: "8px 0 0" }}>
          {err}
        </p>
      )}
    </div>
  );
}

function MultiItem({ bucket, path, index, count, busy, onRemove, onMove }: { bucket: Bucket; path: string; index: number; count: number; busy: boolean; onRemove: () => void; onMove: (to: number) => void }) {
  const url = useFileUrl(bucket, path);
  return (
    <div style={{ width: 150 }}>
      <MediaPreview url={url} path={path} small />
      <div className="admin-actions" style={{ marginTop: 6, gap: 4 }}>
        {/* RTL: "→" moves toward the start (first) */}
        <button type="button" className="btn btn-sm" disabled={busy || index === 0} onClick={() => onMove(index - 1)} aria-label="הקדמה">→</button>
        <button type="button" className="btn btn-sm" disabled={busy || index === count - 1} onClick={() => onMove(index + 1)} aria-label="דחייה">←</button>
        <button type="button" className="btn btn-sm" style={{ color: "#a1281c" }} disabled={busy} onClick={onRemove}>הסרה</button>
      </div>
    </div>
  );
}
