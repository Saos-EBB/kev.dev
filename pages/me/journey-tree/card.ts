// Journey tree (#weg), step 4: the info card on a node. One component for two
// forms (concept: same facts, other trigger and shape):
//   - "tip":    devices with hover (`(hover: hover)`); shown on hover/focus,
//               next to the node, role="tooltip" (the node points to it with
//               aria-describedby). Its buttons answer the mouse only
//               (tabindex -1): a tooltip holds no tab stops.
//   - "pinned": the same card, pinned by a click/Enter (nodes without commits)
//               or by Tab from the node into it. Then it's a non-modal
//               role="dialog" with a close button, reachable by keyboard.
//   - "bubble": devices without hover; a tap opens it under (or over) the
//               node, with an arrow to it. Also a non-modal dialog; it adds
//               "Commits zeigen" (on hover devices a click on the node does that).
// Why tooltip vs. dialog: a tooltip may only describe, it must not hold
// controls a keyboard can't reach; a pinned card holds buttons and stays
// until closed, which is what a (non-modal) dialog is. That's the simplest
// pair of ARIA roles that is correct for both states.
// The card lives in the tree's panel (.jtree, position: relative), so it
// scrolls with the page; it's placed so it never leaves the viewport (it
// flips to the other side of the node at an edge).
import { badgeOf, dateLabel, esc, fullDate, isPlaceholder, titleOf, tr, trackLabel, type JNode, type JourneyData, type Lang } from "./data";
import { satzKeyText, whyText } from "./texts";

export type CardMode = "tip" | "pinned" | "bubble";

/** What the card needs to know besides the node. */
export interface CardCtx {
  data: JourneyData;
  lang: Lang;
  /** the node has commits (stufe 3) to unfold, and whether they're unfolded */
  hasCommits: boolean;
  expanded: boolean;
  /** the panel in #projekte for "Zum Projekt →"; null: none (or not on the page) */
  panel: HTMLElement | null;
}

/**
 * One text of the card as a <p>: live only real ones, a [KEVIN: …]
 * placeholder shows in dev only, marked (.is-dev). `label`: a bold lead-in
 * ("Warum"), which goes away together with the text.
 */
function textHtml(cls: string, text: string | null | undefined, label = ""): string {
  if (!text) return "";
  const dev = isPlaceholder(text);
  if (dev && !import.meta.env.DEV) return "";
  return `<p class="${cls}${dev ? " is-dev" : ""}">${label ? `<b>${esc(label)}</b> ` : ""}${esc(text)}</p>`;
}

/**
 * The node's sentence: its i18n text (texts.ts, step 5) where it has one,
 * else history.json's `satz` (placeholders there are null in the build).
 */
const satzHtml = (n: JNode, lang: Lang) => textHtml("jc-satz", satzKeyText(n.id, lang) ?? n.satz);

/** The WARUM (texts.ts); nodes without one have no slot (no heading, no space). */
const whyHtml = (n: JNode, lang: Lang) => textHtml("jc-why", whyText(n.id, lang), tr(lang, "jtree.card.why"));

/** The card's inner HTML; null when there is nothing to show (a phase without its sentence, live). */
export function cardHtml(n: JNode, ctx: CardCtx, mode: CardMode): string | null {
  const { lang } = ctx;
  const closeBtn =
    mode === "tip" ? "" : `<button type="button" class="jc-close" data-act="close" aria-label="${esc(tr(lang, "jtree.card.close"))}">×</button>`;

  // on a touch device a phase says only its sentence (concept: phases are chapters, not projects)
  if (mode === "bubble" && n.typ === "phase") {
    const s = satzHtml(n, lang);
    return s ? closeBtn + s : null;
  }

  const title = titleOf(n, lang);
  const date = n.datum && n.datum !== "fehlt" ? fullDate(n.datum, lang) : dateLabel(n, lang);
  const badge = badgeOf(n, lang);
  const meta = [
    date ? `<span class="jc-date">${esc(date)}</span>` : "",
    n.track ? `<span class="jc-track">${esc(trackLabel(n.track))}</span>` : "",
    badge ? `<span class="jc-badge">${esc(badge)}</span>` : "",
  ].join("");

  // the repo: a commit names its repo and (public only) links its hash;
  // anything else gets the repo's commits and active days. Private repos: name, no link.
  const repo = n.repo ? ctx.data.repos.find((r) => r.id === n.repo) : undefined;
  let repoLine = "";
  if (repo && n.typ === "commit") {
    const hash = n.hash && repo.url
      ? `<a class="jc-hash" href="${esc(`${repo.url}/commit/${n.hash}`)}" target="_blank" rel="noopener" title="${esc(tr(lang, "jtree.card.onGithub"))}"${mode === "tip" ? ' tabindex="-1"' : ""}>${esc(n.hash)} ↗</a>`
      : "";
    repoLine = `<p class="jc-repo">${esc(repo.name)}${hash ? " · " + hash : ""}</p>`;
  } else if (repo) {
    const num = (v: number) => v.toLocaleString(lang === "de" ? "de-DE" : "en-US");
    const stats = [
      repo.commitCount !== null ? `${num(repo.commitCount)} ${esc(tr(lang, "jtree.card.commits"))}` : "",
      repo.activeDays !== null ? `${num(repo.activeDays)} ${esc(tr(lang, "jtree.card.activeDays"))}` : "",
    ].filter(Boolean).join(" · ");
    repoLine = `<p class="jc-repo"><span class="jc-repo-name">${esc(tr(lang, "jtree.card.repo"))} ${esc(repo.name)}</span>${stats ? `<br>${stats}` : ""}</p>`;
  }

  const upload = n.uploadDatum ? `<p class="jc-upload">${esc(tr(lang, "jtree.card.uploaded"))} ${esc(fullDate(n.uploadDatum, lang))}</p>` : "";

  // buttons: in a tooltip for the mouse only (see the top)
  const tab = mode === "tip" ? ' tabindex="-1"' : "";
  const actions = [
    mode === "bubble" && ctx.hasCommits
      ? `<button type="button" class="jc-btn" data-act="commits"${tab}>${esc(tr(lang, ctx.expanded ? "jtree.card.hideCommits" : "jtree.card.showCommits"))}</button>`
      : "",
    ctx.panel ? `<button type="button" class="jc-btn jc-btn--go" data-act="project"${tab}>${esc(tr(lang, "jtree.card.toProject"))}</button>` : "",
  ].join("");

  return (
    closeBtn +
    `<p class="jc-title">${esc(title)}</p>` +
    (meta ? `<p class="jc-meta">${meta}</p>` : "") +
    satzHtml(n, lang) +
    whyHtml(n, lang) +
    repoLine +
    upload +
    (actions ? `<p class="jc-actions">${actions}</p>` : "")
  );
}

/** where the card points: the node's shape, or its box on screen (render.ts, while the node is still flying in) */
export type Anchor = Element | { left: number; right: number; top: number; bottom: number; width: number; height: number };

const MARGIN = 8; // to the viewport's edge
const GAP = 12; // node → card

/** The card element and where it is; render.ts decides when it opens and closes. */
export class NodeCard {
  readonly el: HTMLDivElement;
  /** the node it belongs to (data-id), null while closed */
  nodeId: string | null = null;
  mode: CardMode = "tip";

  private host: HTMLElement;

  constructor(host: HTMLElement) {
    this.host = host;
    this.el = document.createElement("div");
    this.el.id = "jtree-card";
    this.el.className = "jcard";
    this.el.hidden = true;
    host.append(this.el);
  }

  get open() {
    return this.nodeId !== null;
  }

  /**
   * Fills the card for `n` and puts it next to `anchor` (the node's shape, or
   * its screen box); `anchor` null: filled and shown, placed later by the
   * caller (place()). false: nothing to show, the card stays closed.
   */
  show(n: JNode, anchor: Anchor | null, ctx: CardCtx, mode: CardMode): boolean {
    const html = cardHtml(n, ctx, mode);
    if (html === null) {
      this.hide();
      return false;
    }
    this.nodeId = n.id;
    this.mode = mode;
    this.el.innerHTML = html;
    this.el.className = `jcard jcard--${mode}`;
    if (mode === "tip") {
      this.el.setAttribute("role", "tooltip");
      this.el.removeAttribute("aria-label");
    } else {
      this.el.setAttribute("role", "dialog");
      this.el.setAttribute("aria-label", titleOf(n, ctx.lang));
    }
    this.el.hidden = false;
    if (anchor) this.place(anchor);
    return true;
  }

  hide() {
    this.nodeId = null;
    this.el.hidden = true;
    this.el.innerHTML = "";
  }

  /** The focusable things in the card (only in a pinned card or a bubble). */
  focusables(): HTMLElement[] {
    return [...this.el.querySelectorAll<HTMLElement>("button, a[href]")];
  }

  /**
   * Places the card at `anchor`, within the viewport (minus the fixed bars):
   * a tip to the right of the node, at the right edge to its left; a bubble
   * below the node, at the bottom edge above it; both slide back in where
   * they'd still stick out.
   */
  place(anchor: Anchor) {
    const a = anchor instanceof Element ? anchor.getBoundingClientRect() : anchor;
    const h0 = this.host.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-h")) || 0;
    const w = this.el.offsetWidth;
    const h = this.el.offsetHeight;
    const minY = bar + MARGIN;
    const maxY = vh - bar - MARGIN;
    let left: number;
    let top: number;
    let flipped = false;
    if (this.mode === "bubble") {
      left = a.left + a.width / 2 - w / 2;
      top = a.bottom + GAP;
      if (top + h > maxY && a.top - GAP - h >= minY) ((top = a.top - GAP - h), (flipped = true));
    } else {
      left = a.right + GAP;
      if (left + w > vw - MARGIN) ((left = a.left - GAP - w), (flipped = true));
      top = a.top + a.height / 2 - 22; // the title's line level with the node
      top = Math.max(minY, Math.min(top, maxY - h));
    }
    left = Math.max(MARGIN, Math.min(left, vw - MARGIN - w));
    this.el.classList.toggle("is-flipped", flipped);
    // the bubble's arrow points at the node's centre, wherever the bubble slid to
    this.el.style.setProperty("--arrow-x", `${Math.max(14, Math.min(w - 14, a.left + a.width / 2 - left))}px`);
    this.el.style.left = `${left - h0.left}px`;
    this.el.style.top = `${top - h0.top}px`;
  }
}
