/** Square-stroke SVG glyphs (DESIGN.md: no unicode/emoji icons). Decorative: meaning is always in text too. */

export function TrendGlyph({ dir, className }: { dir: "up" | "down"; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 12 12"
      width="10"
      height="10"
      aria-hidden="true"
      focusable="false"
    >
      <path d={dir === "up" ? "M6 1 11 11H1z" : "M6 11 1 1h10z"} fill="currentColor" />
    </svg>
  );
}

export function SortGlyph({ state }: { state: "asc" | "desc" | "none" }) {
  return (
    <svg viewBox="0 0 12 16" width="9" height="12" aria-hidden="true" focusable="false">
      {state !== "desc" && (
        <path d="M6 1 11 7H1z" fill="currentColor" opacity={state === "asc" ? 1 : 0.45} />
      )}
      {state !== "asc" && (
        <path d="M6 15 1 9h10z" fill="currentColor" opacity={state === "desc" ? 1 : 0.45} />
      )}
    </svg>
  );
}
