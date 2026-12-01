// Scrolling to an element from code, the way the page scrolls anyway: through
// Lenis when it runs (main.ts registers it), else (calm = reduced motion, no
// Lenis) a plain jump. The fixed bar at the top (--bar-h, base.css) stays
// out of the way, like scroll-margin-top does for the header's anchors.
import type Lenis from "lenis";

let lenis: Lenis | null = null;

/** main.ts hands over its Lenis instance (none under `calm`). */
export const useLenis = (l: Lenis) => (lenis = l);

/** Scrolls `el` to just below the top bar: glides with Lenis, jumps without. */
export function scrollToEl(el: HTMLElement) {
  const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-h")) || 0;
  // offsetTop, not getBoundingClientRect(): a panel that hasn't come in yet
  // is still shifted by its reveal translate, which would aim too far
  let y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
  const top = y - bar - 8;
  if (lenis) lenis.scrollTo(top);
  else window.scrollTo({ top, behavior: "auto" });
}
