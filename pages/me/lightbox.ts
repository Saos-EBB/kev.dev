// Image viewer for the project screens: a click (or Enter / Space) on a screen
// in a gallery (.gal-slide), a single screen (.proj-shot) or a panel's still
// (.proj-scene--shot) opens it big in a modal <dialog>. Inside a gallery the
// arrows (buttons, ←/→ keys, a swipe) step through the open view's screens;
// Esc, the ✕ or a click next to the image closes it, and the focus goes back
// to the screen it came from. Images of a view that isn't open (data-src) are
// skipped. One dialog for the whole page, built on first open.
import { t } from "./i18n";

const SEL = ".gal-slide img, .proj-shot img, .proj-scene--shot img";

type Shot = { src: string; alt: string; caption: string; w: number; h: number };

let dlg: HTMLDialogElement | null = null;
let img: HTMLImageElement;
let cap: HTMLElement;
let count: HTMLElement;
let prev: HTMLButtonElement;
let next: HTMLButtonElement;
let group: HTMLImageElement[] = [];
let at = 0;
let origin: HTMLElement | null = null;

const shotOf = (el: HTMLImageElement): Shot => ({
  src: el.currentSrc || el.getAttribute("src") || el.dataset.src || "",
  alt: el.alt,
  caption: el.closest("figure")?.querySelector("figcaption")?.textContent?.trim() || el.alt,
  w: el.naturalWidth || +(el.getAttribute("width") ?? 0),
  h: el.naturalHeight || +(el.getAttribute("height") ?? 0),
});

function build() {
  dlg = document.createElement("dialog");
  dlg.className = "lb";
  dlg.setAttribute("data-lenis-prevent", "");
  dlg.innerHTML = `
    <figure class="lb-fig">
      <img class="lb-img" alt="" decoding="async">
      <figcaption class="lb-cap"></figcaption>
    </figure>
    <div class="lb-bar">
      <button type="button" class="lb-prev"><span aria-hidden="true">←</span></button>
      <span class="lb-count" aria-live="polite"></span>
      <button type="button" class="lb-next"><span aria-hidden="true">→</span></button>
      <button type="button" class="lb-close"><span aria-hidden="true">✕</span></button>
    </div>`;
  document.body.append(dlg);
  img = dlg.querySelector(".lb-img")!;
  cap = dlg.querySelector(".lb-cap")!;
  count = dlg.querySelector(".lb-count")!;
  prev = dlg.querySelector(".lb-prev")!;
  next = dlg.querySelector(".lb-next")!;
  prev.addEventListener("click", () => show(at - 1));
  next.addEventListener("click", () => show(at + 1));
  dlg.querySelector(".lb-close")!.addEventListener("click", () => dlg!.close());
  // a click on the dark area (the dialog itself, not the image or the bar) closes
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || (e.target as HTMLElement).classList.contains("lb-fig")) dlg!.close();
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
  });
  // swipe on phones: a mostly horizontal move of more than 50 px
  let x0 = 0, y0 = 0;
  dlg.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  dlg.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(at + (dx < 0 ? 1 : -1));
  }, { passive: true });
  dlg.addEventListener("close", () => {
    document.documentElement.classList.remove("lb-open");
    origin?.focus({ preventScroll: true });
  });
}

function labels() {
  prev.setAttribute("aria-label", t("gal.prev"));
  next.setAttribute("aria-label", t("gal.next"));
  dlg!.querySelector(".lb-close")!.setAttribute("aria-label", t("lb.close"));
}

function show(i: number) {
  if (i < 0 || i >= group.length) return;
  at = i;
  const s = shotOf(group[i]);
  img.src = s.src;
  img.alt = s.alt;
  if (s.w && s.h) { img.width = s.w; img.height = s.h; }
  cap.textContent = s.caption;
  const many = group.length > 1;
  prev.hidden = next.hidden = count.hidden = !many;
  prev.disabled = i === 0;
  next.disabled = i === group.length - 1;
  count.textContent = many ? `${i + 1} / ${group.length}` : "";
}

function open(el: HTMLImageElement) {
  if (!dlg) build();
  labels();
  const track = el.closest(".gal-track");
  group = track
    ? [...track.querySelectorAll<HTMLImageElement>("img")].filter((g) => !g.hasAttribute("data-src"))
    : [el];
  origin = el;
  show(Math.max(0, group.indexOf(el)));
  document.documentElement.classList.add("lb-open");
  dlg!.showModal();
}

export function mountLightbox(root: ParentNode = document) {
  root.querySelectorAll<HTMLImageElement>(SEL).forEach((el) => {
    el.tabIndex = 0;
    el.classList.add("lb-zoom");
  });
  root.addEventListener("click", (e) => {
    const el = (e.target as Element).closest?.(SEL) as HTMLImageElement | null;
    if (el && !el.hasAttribute("data-src")) open(el);
  });
  root.addEventListener("keydown", (e) => {
    const k = (e as KeyboardEvent).key;
    if (k !== "Enter" && k !== " ") return;
    const el = (e.target as Element).closest?.(SEL) as HTMLImageElement | null;
    if (!el || el.hasAttribute("data-src")) return;
    e.preventDefault();
    open(el);
  });
}
