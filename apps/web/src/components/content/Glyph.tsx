import type { ReactNode } from "react";

/** Constructivist geometric glyphs (original, square strokes, 48×48). Decorative: always aria-hidden. */
export type GlyphName =
  | "evolution"
  | "map"
  | "compare"
  | "affordability"
  | "ranking"
  | "explorer"
  | "download"
  | "methodology"
  | "project"
  | "faq"
  | "glossary"
  | "privacy";

const ACCENT_FILL = { fill: "var(--glyph-accent, var(--color-red))" };
const ACCENT_STROKE = { stroke: "var(--glyph-accent, var(--color-red))" };

const shapes: Record<GlyphName, ReactNode> = {
  evolution: (
    <>
      <path d="M4 40h40" stroke="currentColor" strokeWidth="3" />
      <path
        d="M6 34 18 26l8 6 16-20"
        fill="none"
        style={ACCENT_STROKE}
        strokeWidth="5"
        strokeLinecap="square"
      />
      <path
        d="M34 12h8v8"
        fill="none"
        style={ACCENT_STROKE}
        strokeWidth="5"
        strokeLinecap="square"
      />
    </>
  ),
  map: (
    <>
      <rect x="4" y="4" width="12" height="12" fill="currentColor" />
      <rect x="18" y="4" width="12" height="12" style={ACCENT_FILL} />
      <rect x="32" y="4" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" />
      <rect x="4" y="18" width="12" height="12" style={ACCENT_FILL} />
      <rect x="18" y="18" width="12" height="12" fill="currentColor" />
      <rect x="32" y="18" width="12" height="12" style={ACCENT_FILL} />
      <rect x="4" y="32" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" />
      <rect x="18" y="32" width="12" height="12" style={ACCENT_FILL} />
      <rect x="32" y="32" width="12" height="12" fill="currentColor" />
    </>
  ),
  compare: (
    <>
      <rect x="6" y="18" width="14" height="26" fill="currentColor" />
      <rect x="28" y="4" width="14" height="40" style={ACCENT_FILL} />
    </>
  ),
  affordability: (
    <>
      <circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M24 24V5a19 19 0 0 1 16.5 28.5z" style={ACCENT_FILL} />
    </>
  ),
  ranking: (
    <>
      <rect x="4" y="6" width="40" height="8" style={ACCENT_FILL} />
      <rect x="4" y="20" width="28" height="8" fill="currentColor" />
      <rect x="4" y="34" width="16" height="8" fill="currentColor" />
    </>
  ),
  explorer: (
    <>
      <circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="20" cy="20" r="5" style={ACCENT_FILL} />
      <path d="M30 30 44 44" style={ACCENT_STROKE} strokeWidth="6" />
    </>
  ),
  download: (
    <>
      <path d="M24 4v26" stroke="currentColor" strokeWidth="5" />
      <path
        d="M12 20 24 32 36 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="square"
      />
      <rect x="4" y="38" width="40" height="6" style={ACCENT_FILL} />
    </>
  ),
  methodology: (
    <>
      <path d="M4 44 24 4l20 40z" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M14 44 24 24l10 20z" style={ACCENT_FILL} />
    </>
  ),
  project: (
    <>
      <rect x="4" y="16" width="26" height="26" fill="currentColor" />
      <circle cx="32" cy="16" r="12" style={ACCENT_FILL} />
    </>
  ),
  faq: (
    <>
      <rect x="4" y="4" width="40" height="28" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M12 32v12l12-12" fill="currentColor" />
      <rect x="20" y="12" width="8" height="8" style={ACCENT_FILL} />
    </>
  ),
  glossary: (
    <>
      <rect x="4" y="6" width="8" height="8" style={ACCENT_FILL} />
      <rect x="16" y="8" width="28" height="4" fill="currentColor" />
      <rect x="4" y="20" width="8" height="8" fill="currentColor" />
      <rect x="16" y="22" width="22" height="4" fill="currentColor" />
      <rect x="4" y="34" width="8" height="8" fill="currentColor" />
      <rect x="16" y="36" width="26" height="4" fill="currentColor" />
    </>
  ),
  privacy: (
    <>
      <rect x="6" y="20" width="36" height="24" fill="currentColor" />
      <path d="M14 20v-6a10 10 0 0 1 20 0v6" fill="none" stroke="currentColor" strokeWidth="4" />
      <rect x="21" y="27" width="6" height="10" style={ACCENT_FILL} />
    </>
  ),
};

export function Glyph({
  name,
  size = 48,
  className,
}: {
  name: GlyphName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      {shapes[name]}
    </svg>
  );
}
