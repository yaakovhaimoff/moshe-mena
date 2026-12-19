import type { CSSProperties } from "react";

export function Tape({ tone = "mustard", style }: { tone?: "mustard" | "sage" | "rose"; style?: CSSProperties }) {
  return <span aria-hidden className={`tape ${tone === "mustard" ? "" : tone}`} style={style} />;
}

/** Illustrated placeholder silhouette for the portrait frame. */
export function PortraitPlaceholder() {
  return (
    <svg viewBox="0 0 200 250" width="100%" height="100%" role="img" aria-label="מקום לתמונה של משה">
      <rect width="200" height="250" fill="#f0d9a6" />
      <circle cx="160" cy="46" r="26" fill="#e0ad3c" stroke="#2d2118" strokeWidth="3" />
      <path d="M0 250 V196 Q60 150 118 182 T200 170 V250Z" fill="#8da17a" stroke="#2d2118" strokeWidth="3" />
      <circle cx="100" cy="102" r="36" fill="#f6ecd9" stroke="#2d2118" strokeWidth="3.5" />
      <path
        d="M30 250 C30 190 66 160 100 160 C134 160 170 190 170 250Z"
        fill="#c9724f"
        stroke="#2d2118"
        strokeWidth="3.5"
      />
      <path d="M82 104 q4 -5 8 0 M110 104 q4 -5 8 0" stroke="#2d2118" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M88 118 q12 10 24 0" stroke="#2d2118" strokeWidth="3" fill="none" strokeLinecap="round" />
      <text x="100" y="240" textAnchor="middle" fontSize="13" fill="#2d2118" fontFamily="inherit">
        כאן תהיה התמונה שלו
      </text>
    </svg>
  );
}

/** Flat illustrated scene used as a stand-in for member photos. */
export function PhotoScene({ tint = "#e8b27a", variant = 0 }: { tint?: string; variant?: number }) {
  const v = variant % 3;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="400" height="300" fill={tint} />
      <circle cx={v === 0 ? 320 : 90} cy="70" r="34" fill="#fffaf0" stroke="#2d2118" strokeWidth="3" />
      <path d="M0 300 V210 Q100 150 200 200 T400 180 V300Z" fill="#8da17a" stroke="#2d2118" strokeWidth="3" />
      <path d="M0 300 V250 Q120 215 230 250 T400 240 V300Z" fill="#667a56" stroke="#2d2118" strokeWidth="3" />
      {v === 1 ? (
        <g stroke="#2d2118" strokeWidth="3" fill="#c9724f">
          <rect x="150" y="150" width="100" height="70" rx="6" />
          <path d="M140 152 L200 105 L260 152Z" fill="#a65637" />
          <rect x="190" y="182" width="22" height="38" fill="#fffaf0" />
        </g>
      ) : (
        <g stroke="#2d2118" strokeWidth="3">
          <circle cx="150" cy="170" r="20" fill="#f6ecd9" />
          <path d="M120 250 q30 -70 60 0Z" fill="#c9724f" />
          <circle cx="240" cy="178" r="17" fill="#f6ecd9" />
          <path d="M214 250 q26 -62 52 0Z" fill="#e0ad3c" />
        </g>
      )}
    </svg>
  );
}

export function Doodle({ kind = "star", size = 36, color = "#e0ad3c", style }: { kind?: "star" | "heart" | "squiggle" | "sun"; size?: number; color?: string; style?: CSSProperties }) {
  const common = { width: size, height: size, "aria-hidden": true, style } as const;
  if (kind === "heart")
    return (
      <svg viewBox="0 0 32 32" {...common}>
        <path d="M16 28 C2 18 3 7 10 6 c4 0 6 3 6 5 0-2 2-5 6-5 7 1 8 12-6 22Z" fill={color} stroke="#2d2118" strokeWidth="2.2" strokeLinejoin="round" />
      </svg>
    );
  if (kind === "squiggle")
    return (
      <svg viewBox="0 0 64 20" {...common} width={size * 2}>
        <path d="M2 10 q8 -12 15 0 t15 0 t15 0 t15 0" fill="none" stroke={color} strokeWidth="3.4" strokeLinecap="round" />
      </svg>
    );
  if (kind === "sun")
    return (
      <svg viewBox="0 0 40 40" {...common}>
        <circle cx="20" cy="20" r="8" fill={color} stroke="#2d2118" strokeWidth="2.2" />
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={i} x1="20" y1="3" x2="20" y2="9" stroke="#2d2118" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${i * 45} 20 20)`} />
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 32 32" {...common}>
      <path d="M16 3 l3.8 8.6 9.2 .9 -7 6.2 2.1 9.1 -8.1 -4.8 -8.1 4.8 2.1 -9.1 -7 -6.2 9.2 -.9Z" fill={color} stroke="#2d2118" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}
