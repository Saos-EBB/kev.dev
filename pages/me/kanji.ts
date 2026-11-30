// Hovercards for the kanji: pointing at one (or tapping it, or tabbing to it)
// shows its reading and what it means, in the current language, on a plate
// like every other block. Every kanji run in the page text is wrapped once at
// start (the kickers, the header's 我, the 息子 seal); the holograms carry
// theirs in data-kanji. The card's text is built on each show, so a language
// switch needs nothing extra.
import "./kanji.css";
import { t, type Key } from "./i18n";

type Entry = { kana: string; romaji: string; mean: Key };

const KANJI: Record<string, Entry> = {
  我: { kana: "われ", romaji: "ware", mean: "kanji.ware" },
  遊: { kana: "あそび", romaji: "asobi", mean: "kanji.asobi" },
  道: { kana: "みち", romaji: "michi", mean: "kanji.michi" },
  作: { kana: "つくる", romaji: "tsukuru", mean: "kanji.tsukuru" },
  学: { kana: "まなぶ", romaji: "manabu", mean: "kanji.manabu" },
  話: { kana: "はなす", romaji: "hanasu", mean: "kanji.hanasu" },
  息子: { kana: "むすこ", romaji: "musuko", mean: "kanji.musuko" },
  窓: { kana: "まど", romaji: "mado", mean: "kanji.mado" },
};

const RUN = /[\u3040-\u30ff\u4e00-\u9fff]+/g;
const HAS = /[\u3040-\u30ff\u4e00-\u9fff]/; // no /g: test() keeps no state

// a run that is a known word stays whole (息子), otherwise each known kanji on its own
function pieces(run: string): string[] {
  return KANJI[run] ? [run] : [...run];
}

/** Wraps every known kanji in text under `root` in a focusable span[data-kanji]. */
function wrapText(root: Node) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement?.closest("script, style, .holo, .wm, [data-kanji]") || !HAS.test(n.nodeValue ?? "")
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const text = node.nodeValue!;
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const m of text.matchAll(RUN)) {
      frag.append(text.slice(last, m.index));
      for (const p of pieces(m[0])) {
        if (!KANJI[p]) { frag.append(p); continue; }
        const span = document.createElement("span");
        span.className = "kj";
        span.dataset.kanji = p;
        span.tabIndex = 0;
        span.textContent = p;
        frag.append(span);
      }
      last = m.index! + m[0].length;
    }
    frag.append(text.slice(last));
    node.replaceWith(frag);
  }
}

export function initKanjiCards() {
  wrapText(document.body);
  // the holograms: hover only (they're decoration, the kicker beside them is focusable)
  document.querySelectorAll<HTMLElement>(".holo").forEach((h) => {
    const k = h.querySelector<HTMLElement>(".holo-glyph")?.dataset.k;
    if (k && KANJI[k]) h.dataset.kanji = k;
  });

  const card = document.createElement("div");
  card.className = "kj-card";
  card.setAttribute("role", "tooltip");
  card.id = "kj-card";
  document.body.append(card);

  let current: HTMLElement | null = null;

  const show = (el: HTMLElement) => {
    const k = el.dataset.kanji!;
    const e = KANJI[k];
    if (!e) return;
    current = el;
    card.innerHTML = `
      <span class="kj-card-glyph" lang="ja">${k}</span>
      <span class="kj-card-text">
        <span class="kj-card-read"><span lang="ja">${e.kana}</span> · ${e.romaji}</span>
        <span class="kj-card-mean">${t(e.mean)}</span>
      </span>`;
    el.setAttribute("aria-describedby", card.id);
    card.classList.add("is-on");
    place(el);
  };

  const hide = () => {
    current?.removeAttribute("aria-describedby");
    current = null;
    card.classList.remove("is-on");
  };

  // above the target if there's room, else below; always inside the viewport
  const place = (el: HTMLElement) => {
    const target = el.classList.contains("holo") ? el.querySelector(".holo-glyph")! : el;
    const r = target.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const gap = 12, edge = 16;
    let top = r.top - c.height - gap;
    if (top < edge + 44) top = r.bottom + gap; // the header is 44 px
    top = Math.min(top, innerHeight - c.height - edge);
    const left = Math.min(Math.max(r.left + r.width / 2 - c.width / 2, edge), innerWidth - c.width - edge);
    card.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
  };

  const target = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>("[data-kanji]") ?? null;

  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = target(e);
    if (el && el !== current) show(el);
  });
  document.addEventListener("pointerout", (e) => {
    if (e.pointerType !== "mouse" || !current) return;
    const to = (e.relatedTarget as Element | null)?.closest?.("[data-kanji]");
    if (to !== current) hide();
  });
  // touch and pen: a tap opens it, a tap anywhere else (or the same kanji) closes it
  let mouse = false;
  document.addEventListener("pointerdown", (e) => (mouse = e.pointerType === "mouse"));
  document.addEventListener("click", (e) => {
    if (mouse) return; // the mouse has hover
    const el = target(e);
    if (el && el !== current) show(el);
    else if (current) hide();
  });
  document.addEventListener("focusin", (e) => {
    const el = target(e);
    if (el) show(el);
  });
  document.addEventListener("focusout", (e) => {
    if (target(e) === current) hide();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
  });
  // the page moves under it: follow while scrolling, without layout thrash on idle
  addEventListener("scroll", () => current && place(current), { passive: true });
  addEventListener("resize", hide);
}
