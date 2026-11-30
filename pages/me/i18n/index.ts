// Language switch for /me: DE/EN without a reload. The texts are already in
// the page (German, index.html); switching only swaps the textContent of
// every [data-i18n] element and the attributes named in [data-i18n-attr]
// ("alt:key" or "aria-label:key", several separated by ";"). Nothing is
// re-rendered, so the scroll position and running animations stay.
import { de, type Key } from "./de";
import { en } from "./en";

export type { Key };

type Lang = "de" | "en";
const KEY = "kev-me-lang";

// the visitor's earlier choice, else the browser's language (en* → en), else de
function initialLang(): Lang {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === "de" || stored === "en") return stored;
  } catch { /* storage blocked: fall through */ }
  return navigator.language.toLowerCase().startsWith("en") ? "en" : "de";
}

let lang: Lang = initialLang();

/** The current language (for what is formatted rather than looked up, e.g. numbers). */
export const currentLang = () => lang;

/** Fired on document after every applyLang(), for generated parts that format per language. */
export const LANG_EVENT = "me:lang";

const warned = new Set<string>();

/** The text for `key` in the current language; an empty EN text falls back to DE (warned once per key; tsc already demands every key in en.ts). */
export function t(key: Key): string {
  if (lang === "de") return de[key];
  const text = en[key];
  if (text) return text;
  if (!warned.has(key)) {
    warned.add(key);
    console.warn(`[i18n] missing en text for "${key}", showing de`);
  }
  return de[key];
}

// the HTML-special characters, for texts put into generated markup
const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

/** t(), escaped for markup built as a string (attribute values and text alike). */
export const tHtml = (key: Key) => t(key).replace(/[&<>"]/g, (c) => ESC[c]);

/** true when `s` is a dictionary key (the diagrams mix keys with names and tech terms). */
export const isKey = (s: string): s is Key => Object.hasOwn(de, s);

/** Writes the current language into everything under `root` that carries a key, and into <html lang>. */
export function applyLang(root: ParentNode = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n as Key);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-attr]").forEach((el) => {
    for (const pair of el.dataset.i18nAttr!.split(";")) {
      const [attr, key] = pair.split(":");
      el.setAttribute(attr, t(key as Key));
    }
  });
  document.dispatchEvent(new Event(LANG_EVENT));
}

/** The DE/EN buttons in the header (`nav`), aria-pressed on the current one. */
export function initLangSwitch(nav: HTMLElement | null) {
  if (!nav) return;
  nav.innerHTML = (["de", "en"] as const).map((l) => `<button type="button" data-lang="${l}" lang="${l}">${l.toUpperCase()}</button>`).join("");
  const mark = () => nav.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  nav.addEventListener("click", (e) => {
    const next = (e.target as HTMLElement).closest("button")?.dataset.lang as Lang | undefined;
    if (!next || next === lang) return;
    lang = next;
    try { localStorage.setItem(KEY, lang); } catch { /* this visit only */ }
    applyLang();
    mark();
  });
  mark();
}
