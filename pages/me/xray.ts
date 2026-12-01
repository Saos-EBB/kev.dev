// The X-ray switch of #projekte (konzept-projekte.md 1b, 1c, 3): one button
// in the section head that stays in view (sticky) while you're in the
// section. Off (start): the manga layer only. On: every panel's .proj-xray
// shows too, the panels get longer.
//
// - Without JS there's no button and nothing is hidden: both layers show,
//   one under the other (the hiding needs .has-xray, set here).
// - Switching only flips one class on the section (.is-xray), so the cost is
//   one layout of the section, not a re-render of the panels (INP).
// - The panel in the middle of the screen stays where it is: measured before
//   and after, the scroll makes up the difference.
// - The choice is kept in localStorage (when allowed).
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { tHtml } from "./i18n";

const KEY = "kev-me-xray";

function stored(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}

function store(on: boolean) {
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* this visit only */ }
}

/** The panel nearest to the middle of the screen (the one that contains it, if any). */
function centerPanel(section: HTMLElement): HTMLElement | null {
  const mid = innerHeight / 2;
  let best: HTMLElement | null = null, bestDist = Infinity;
  section.querySelectorAll<HTMLElement>(".proj").forEach((p) => {
    const r = p.getBoundingClientRect();
    const dist = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0;
    if (dist < bestDist) { best = p; bestDist = dist; }
  });
  return best;
}

/** Top edge in the page from the layout (offsetTop), so a panel still sliding in (reveal) doesn't skew it. */
function layoutTop(el: HTMLElement) {
  let y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
  return y;
}

/** `onSwitch`: told the state at start and after every switch (projects.ts loads the graphs on the first "on"). */
export function initXray(section: HTMLElement, onSwitch?: (on: boolean) => void) {
  section.classList.add("has-xray");

  // a zero-height bar right under the head: the button hangs from it and
  // sticks below the page header until the section ends
  const bar = document.createElement("div");
  bar.className = "xray-bar";
  bar.innerHTML = `<button type="button" class="xray-switch" aria-pressed="false" aria-label="${tHtml("proj.xray.label")}" data-i18n-attr="aria-label:proj.xray.label">
    <span class="xray-switch-led" aria-hidden="true"></span><span data-i18n="proj.xray.toggle">${tHtml("proj.xray.toggle")}</span>
  </button>`;
  section.querySelector(":scope > .sec-head")?.after(bar);
  const button = bar.querySelector("button")!;

  const apply = (on: boolean) => {
    section.classList.toggle("is-xray", on);
    button.setAttribute("aria-pressed", String(on));
    onSwitch?.(on);
  };

  apply(stored());

  button.addEventListener("click", () => {
    const on = !section.classList.contains("is-xray");
    // keep the panel in the middle of the screen in place
    const anchor = centerPanel(section);
    // position on screen = layout top - scroll (sections.css turns the
    // browser's own scroll anchoring off here, so it can't correct twice)
    const before = anchor ? layoutTop(anchor) - scrollY : 0;
    apply(on);
    if (anchor) {
      const shift = layoutTop(anchor) - scrollY - before;
      if (Math.abs(shift) >= 1) window.scrollBy({ top: shift, behavior: "instant" });
    }
    store(on);
    // the diagrams' scroll timelines (projects.ts) and everything below
    // moved: measure again, after the switch has been painted
    requestAnimationFrame(() => setTimeout(() => ScrollTrigger.refresh(), 0));
  });
}
