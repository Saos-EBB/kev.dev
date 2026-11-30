// The four colorways (tokens.css). The page's <head> already applied the
// saved one before first paint; this adds the switch in the header.
const LOOKS = ["gift", "welle", "blood", "paper"] as const;
const KEY = "kev-look";

export function initLookSwitch(nav: HTMLElement | null) {
  if (!nav) return;
  const html = document.documentElement;
  const current = () => html.dataset.look ?? "gift";
  nav.innerHTML = LOOKS.map((l) => `<button type="button" data-look="${l}">${l}</button>`).join("");
  const mark = () => nav.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.look === current())));
  nav.addEventListener("click", (e) => {
    const look = (e.target as HTMLElement).closest("button")?.dataset.look;
    if (!look) return;
    html.dataset.look = look;
    try { localStorage.setItem(KEY, look); } catch { /* this visit only */ }
    mark();
  });
  mark();
}
