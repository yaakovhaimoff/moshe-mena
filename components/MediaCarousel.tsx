"use client";

import { useRef, useState } from "react";
import type { MediaKind } from "@/lib/types";

export type Slide = { url: string; kind: MediaKind };

/**
 * Side-to-side swipeable gallery (native scroll-snap, so touch, trackpad and mouse-wheel all work),
 * with arrows and dots for mouse users. Works in RTL: "next" is always the visually-forward direction.
 * A single item renders without any controls.
 */
export function MediaCarousel({ slides, alt, ratio = "4 / 3", fit = "cover", onOpen }: { slides: Slide[]; alt: string; ratio?: string; fit?: "cover" | "contain"; onOpen?: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const n = slides.length;

  function onScroll() {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    setI(Math.min(n - 1, Math.round(Math.abs(el.scrollLeft) / el.clientWidth)));
  }

  function goTo(next: number) {
    const el = track.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const left = next * el.clientWidth * (rtl ? -1 : 1);
    el.scrollTo({ left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  return (
    <div
      className="carousel"
      style={{ ["--ratio" as string]: ratio }}
      role={n > 1 ? "group" : undefined}
      aria-roledescription={n > 1 ? "גלריה" : undefined}
      aria-label={n > 1 ? `${alt}, ${n} פריטים` : undefined}
      // keep the board's card-swipe and the page's own gestures from stealing this one
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (n < 2) return;
        if (e.key === "ArrowLeft") { e.stopPropagation(); goTo(Math.min(n - 1, i + 1)); }
        if (e.key === "ArrowRight") { e.stopPropagation(); goTo(Math.max(0, i - 1)); }
      }}
    >
      <div className="carousel-track" ref={track} onScroll={onScroll} tabIndex={n > 1 ? 0 : undefined}>
        {slides.map((s, k) => (
          <div className="carousel-slide" key={s.url + k} aria-label={n > 1 ? `${k + 1} מתוך ${n}` : undefined}>
            {s.kind === "image" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.url} alt={n > 1 ? `${alt} (${k + 1}/${n})` : alt} loading={k === 0 ? "eager" : "lazy"} draggable={false} className={onOpen ? "tap" : undefined} onClick={onOpen} style={{ objectFit: fit }} />
            )}
            {s.kind === "video" && <video src={s.url} controls playsInline preload="metadata" />}
            {s.kind === "audio" && <audio src={s.url} controls preload="metadata" />}
          </div>
        ))}
      </div>

      {n > 1 && (
        <>
          <button type="button" className="carousel-arrow prev" onClick={() => goTo(Math.max(0, i - 1))} disabled={i === 0} aria-label="הקודם">
            →
          </button>
          <button type="button" className="carousel-arrow next" onClick={() => goTo(Math.min(n - 1, i + 1))} disabled={i === n - 1} aria-label="הבא">
            ←
          </button>
          <div className="carousel-dots" aria-hidden>
            {slides.map((_, k) => (
              <i key={k} className={k === i ? "on" : ""} />
            ))}
          </div>
          <span className="carousel-count" aria-live="polite">{i + 1}/{n}</span>
        </>
      )}
    </div>
  );
}
