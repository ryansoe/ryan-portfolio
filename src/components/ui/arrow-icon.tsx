// Outbound-link arrow. Rests pointing right and turns up-right while its `.arrow-link`
// is hovered or keyboard-focused (rule in globals.css). The tail (3,8) and the tips
// (8,3), (13,8), (8,13) are the corners of a square, so the turned arrow is a clean ↗.
// `upRight` draws it permanently turned (no hover turn); use it on a link without `.arrow-link`.
export const ArrowIcon = ({ upRight = false }: { upRight?: boolean }) => (
  <svg
    viewBox="0 0 16 16"
    width="1em"
    height="1em"
    aria-hidden="true"
    className={upRight ? "arrow-icon -rotate-45" : "arrow-icon"}
  >
    <path
      d="M3 8h10M8 3l5 5-5 5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
    />
  </svg>
);
