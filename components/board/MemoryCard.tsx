import { PhotoScene, Tape } from "@/components/illustrations";
import { TYPE_LABEL, type Memory } from "@/lib/types";

export function rotationFor(id: string, max = 2.4) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 1000) / 1000) * max * 2 - max;
}

const WAVE = [14, 26, 38, 20, 44, 30, 18, 40, 28, 12, 34, 46, 22, 36, 16, 28, 40, 20];

export function authorLine(m: Memory) {
  if (m.isAnonymous) return { name: "שיתוף אנונימי", rel: m.relationship };
  return { name: m.authorName || "אחד מהאוהבים", rel: m.relationship };
}

export function MemoryCard({
  memory: m,
  clamp = false,
  onMore,
}: {
  memory: Memory;
  clamp?: boolean;
  onMore?: () => void;
}) {
  const a = authorLine(m);
  const hasPhoto = m.type === "photo" || (m.type === "media" && m.mediaKind === "video");
  const cls = m.type === "story" ? "note" : m.type === "message" ? "message" : m.type === "photo" ? "polaroid" : "media";
  const tone = m.type === "message" ? "sage" : m.type === "media" ? "rose" : "mustard";
  const variant = Math.abs(m.id.charCodeAt(m.id.length - 1));

  return (
    <article className={`mem ${cls}`} aria-label={m.title || TYPE_LABEL[m.type]}>
      <Tape tone={tone} />
      {m.pinned && <span className="mem-pin">📌 מוצמד</span>}

      {hasPhoto && (
        <div className="photo-ph">
          <PhotoScene tint={m.mediaTint} variant={variant} />
          {m.mediaKind === "video" && (
            <span
              aria-hidden
              style={{
                position: "absolute",
                inset: 0,
                display: "grid",
                placeItems: "center",
              }}
            >
              <span className="wave" style={{ width: 54, height: 54, padding: 0, justifyContent: "center", borderRadius: "50%", marginBottom: 0 }}>
                <span style={{ fontSize: 20, marginInlineStart: -3 }}>▶</span>
              </span>
            </span>
          )}
        </div>
      )}

      {m.type === "media" && m.mediaKind === "audio" && (
        <div className="wave" role="img" aria-label="הקלטה קולית">
          <span className="play" aria-hidden>
            ▶
          </span>
          {WAVE.map((h, i) => (
            <i key={i} style={{ height: h }} />
          ))}
        </div>
      )}

      <span className="mem-type">{TYPE_LABEL[m.type]}</span>
      {m.title && <h3 className="mem-title">{m.title}</h3>}

      {m.type === "message" ? (
        <div className={`bubble ${clamp ? "clamp" : ""}`}>{m.body}</div>
      ) : (
        <p className={`mem-body ${clamp ? "clamp" : ""}`}>{m.body}</p>
      )}

      {clamp && onMore && (
        <button className="btn btn-sm" onClick={onMore} style={{ marginBottom: 14 }}>
          קראו עוד
        </button>
      )}

      <div className="mem-author">
        <strong>{a.name}</strong>
        <span>{a.rel}</span>
      </div>
    </article>
  );
}
