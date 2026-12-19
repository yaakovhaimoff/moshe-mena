"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { MemoryCard, rotationFor } from "./MemoryCard";
import { Modal } from "@/components/Modal";
import { TYPE_LABEL, type Memory, type MemoryType } from "@/lib/types";

type Filter = "all" | MemoryType;
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "הכל" },
  { key: "story", label: TYPE_LABEL.story },
  { key: "message", label: TYPE_LABEL.message },
  { key: "photo", label: TYPE_LABEL.photo },
  { key: "media", label: TYPE_LABEL.media },
];

const PAGE = 10;
const SWIPE_DISTANCE = 90;
const SWIPE_VELOCITY = 500;

export function Board({ memories, loading = false, onAdd }: { memories: Memory[]; loading?: boolean; onAdd: () => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<"stack" | "grid">("stack");
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [shown, setShown] = useState(PAGE); // grid view: how many cards are visible
  const [open, setOpen] = useState<Memory | null>(null);

  // published only, pinned first, then newest first
  const list = useMemo(() => {
    return memories
      .filter((m) => m.status === "published" && (filter === "all" || m.type === filter))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));
  }, [memories, filter]);

  const n = list.length;
  const safeIndex = n ? index % n : 0;
  const current = list[safeIndex];

  const go = useCallback(
    (d: 1 | -1) => {
      if (!n) return;
      setDir(d);
      setIndex((i) => (((i + d) % n) + n) % n);
    },
    [n],
  );

  function onDragEnd(_: unknown, info: PanInfo) {
    const power = Math.abs(info.offset.x) > SWIPE_DISTANCE || Math.abs(info.velocity.x) > SWIPE_VELOCITY;
    if (!power) return;
    // swipe toward the start side (right in RTL) = next, the other way = previous
    go(info.offset.x > 0 ? 1 : -1);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    // RTL: left arrow = next (visually forward)
    if (e.key === "ArrowLeft") go(1);
    if (e.key === "ArrowRight") go(-1);
  }

  return (
    <section id="board" className="section">
      <div className="container">
        <div className="board-head">
          <div>
            <h2 className="section-title">לוח הזיכרונות</h2>
            <p className="section-sub" style={{ margin: 0 }}>
              סיפורים, הודעות ותמונות מכל מי שהכיר אותו. החליקו הצידה או לחצו על החצים.
            </p>
          </div>
          <div className="toggle" role="group" aria-label="תצוגה">
            <button aria-pressed={view === "stack"} onClick={() => setView("stack")}>
              ערימה
            </button>
            <button aria-pressed={view === "grid"} onClick={() => setView("grid")}>
              רשת
            </button>
          </div>
        </div>

        <div className="chips" role="group" aria-label="סינון לפי סוג" style={{ marginBottom: 12 }}>
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className="chip"
              aria-pressed={filter === f.key}
              onClick={() => {
                setFilter(f.key);
                setIndex(0);
                setShown(PAGE);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="section-sub" style={{ textAlign: "center", margin: "48px auto" }}>טוענים את הזיכרונות…</p>
        ) : n === 0 ? (
          <div className="shared-note" style={{ margin: "32px auto", textAlign: "center" }}>
            <h3>עוד אין כאן זיכרונות מהסוג הזה</h3>
            <p style={{ margin: "6px 0 14px" }}>רוצים להיות הראשונים?</p>
            <button className="btn btn-primary" onClick={onAdd}>
              הוסיפו זיכרון
            </button>
          </div>
        ) : view === "stack" ? (
          <div onKeyDown={onKeyDown}>
            <div className="stack-area" aria-roledescription="קרוסלה" aria-live="polite">
              {n > 2 && <div className="stack-ghost" style={{ transform: "rotate(3.5deg) translateY(10px)", opacity: 0.8 }} aria-hidden />}
              {n > 1 && <div className="stack-ghost" style={{ transform: "rotate(-2.8deg) translateY(5px)", opacity: 0.9 }} aria-hidden />}

              <AnimatePresence mode="popLayout" custom={dir} initial={false}>
                <motion.div
                  key={current.id}
                  className="stack-card-wrap"
                  custom={dir}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.7}
                  onDragEnd={onDragEnd}
                  whileDrag={{ cursor: "grabbing" }}
                  style={{ touchAction: "pan-y", cursor: "grab" }}
                  variants={{
                    enter: (d: 1 | -1) => ({ x: d * -260, opacity: 0, rotate: d * -8 }),
                    center: { x: 0, opacity: 1, rotate: rotationFor(current.id, 2) },
                    exit: (d: 1 | -1) => ({ x: d * 320, opacity: 0, rotate: d * 10, transition: { duration: 0.28 } }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ type: "spring", stiffness: 300, damping: 28 }}
                >
                  <MemoryCard memory={current} clamp onMore={() => setOpen(current)} />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="stack-controls">
              <button className="btn btn-icon" onClick={() => go(-1)} aria-label="הזיכרון הקודם" disabled={n < 2}>
                →
              </button>
              <span className="stack-count" aria-live="polite">
                {safeIndex + 1} מתוך {n}
              </span>
              <button className="btn btn-icon btn-primary" onClick={() => go(1)} aria-label="הזיכרון הבא" disabled={n < 2}>
                ←
              </button>
            </div>
            <p className="swipe-hint">אפשר גם להחליק, או להשתמש בחצי המקלדת</p>
          </div>
        ) : (
          <div className="masonry" style={{ marginTop: 24 }}>
            {list.slice(0, shown).map((m) => (
              <div key={m.id} style={{ transform: `rotate(${rotationFor(m.id)}deg)` }}>
                <MemoryCard memory={m} clamp onMore={() => setOpen(m)} />
              </div>
            ))}
          </div>
        )}
        {!loading && n > 0 && view === "grid" && (
          <div className="more-row">
            {shown < n ? (
              <button className="btn" onClick={() => setShown((x) => x + PAGE)}>
                הצגת {Math.min(PAGE, n - shown)} נוספים
                <small style={{ marginInlineStart: 8, color: "var(--ink-soft)" }}>
                  ({shown} מתוך {n})
                </small>
              </button>
            ) : (
              n > PAGE && <p className="swipe-hint" style={{ margin: 0 }}>זה הכל. הצגנו את כל {n} הזיכרונות.</p>
            )}
          </div>
        )}

        <div className="cta-band">
          <button className="btn btn-primary" onClick={onAdd}>
            יש לכם זיכרון? הוסיפו אותו
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <Modal label={open.title || "זיכרון"} onClose={() => setOpen(null)}>
            <div style={{ paddingTop: 24 }}>
              <MemoryCard memory={open} />
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </section>
  );
}
