"use client";

import { Doodle, PortraitPlaceholder, Tape } from "@/components/illustrations";
import { MediaCarousel } from "@/components/MediaCarousel";
import { site } from "@/content/site";
import { useSiteContent } from "@/lib/content";
import { publicUrl } from "@/lib/media";

export function Hero() {
  const c = useSiteContent();
  return (
    <section id="story" className="hero">
      <div className="container">
        <div className="hero-grid">
          <div>
            <span className="eyebrow">אתר זיכרון משפחתי</span>
            <h1>{c.fullName}</h1>
            <p className="hand" style={{ fontSize: 26, margin: "6px 0 24px", color: "var(--terracotta-d)" }}>
              {c.tagline}
            </p>
            <div className="bio">
              {c.bio.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            <div className={`quote-card ${c.quote ? "" : "empty"}`}>
              {c.quote ? (
                <>
                  <Tape tone="rose" />
                  <span className="quote-mark" aria-hidden>
                    ”
                  </span>
                  <p className="quote-text" style={{ margin: 0 }}>
                    {c.quote}
                  </p>
                </>
              ) : (
                <p className="hand" style={{ margin: 0, fontSize: 21 }}>
                  {site.quoteEmpty}
                </p>
              )}
            </div>
          </div>

          <div className="portrait-wrap">
            <Doodle kind="sun" size={64} color="#e0ad3c" style={{ position: "absolute", top: -34, insetInlineEnd: -18, zIndex: 4 }} />
            <Doodle kind="star" size={34} color="#8da17a" style={{ position: "absolute", bottom: 20, insetInlineStart: -22, zIndex: 4 }} />
            <div className="portrait">
              <Tape tone="mustard" />
              <div className="portrait-img">
                {c.portraitPaths.length > 0 ? (
                  <MediaCarousel
                    slides={c.portraitPaths.map((p) => ({ url: publicUrl(p)!, kind: "image" as const }))}
                    alt={`תמונה של ${c.fullName}`}
                    ratio="4 / 5"
                  />
                ) : (
                  <PortraitPlaceholder />
                )}
              </div>
              <span className="portrait-cap">{c.fullName}</span>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 48 }}>
          <h2 className="section-title" style={{ fontSize: 28 }}>
            קצת עליו
          </h2>
          <p className="section-sub" style={{ marginBottom: 12 }}>
            דברים שאי אפשר לשכוח.
          </p>
          <div className="sticker-wall">
            {c.stickers.map((s, i) => (
              <span key={`${s.text}-${i}`} className={`sticker ${s.tone}`} style={{ transform: `rotate(${[-3, 2, -1.5, 3, -2.5, 1.5, -1, 2.5][i % 8]}deg)` }}>
                {s.text}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
