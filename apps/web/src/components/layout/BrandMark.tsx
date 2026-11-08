/** Geometric logomark: a red wedge driving into a black/cream block (constructivist, original). Decorative. */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1" y="1" width="30" height="30" fill="currentColor" />
      <path d="M1 31 31 1v30z" fill="#cc0000" />
      <rect x="7" y="13" width="6" height="12" fill="#1a1a1a" />
    </svg>
  );
}
