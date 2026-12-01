// Journey tree (#weg), steps 2 + 3: the SVG and the global +/- switch
// (level 1 ↔ 2, concept #3). index.html already holds the tree as a nested
// list (written at build time by vite.config.ts, "journey-tree"), so without
// JS it reads as a list. With JS the SVG tree is shown and the list stays for
// screen readers (visually hidden; the SVG is aria-hidden):
//   - ≥ 700 px the structure tree (layout-desktop.ts);
//   - < 700 px the git-log-style graph (layout-mobile.ts, concept #15), which
//     always starts at level 1 (concept #16).
// Both are redrawn from the same TreeNode on every switch and language change,
// on crossing 700 px (resize, rotating) and, on mobile, on a width change
// (the labels wrap to the width).
// Step 4 (interaction): every node is a button (tabindex, role, aria-label).
// What it does depends on `(hover: hover)`, not on the width:
//   - with hover: hover/focus shows the info card (card.ts, "tip"); it stays
//     while the pointer is on the node or the card (short close delay).
//     Click/Enter on a node with commits unfolds them (stufe 3); on any other
//     node it pins the card, a second click or Esc closes it. Tab from a node
//     into its card's buttons pins it too.
//   - without hover: a tap opens the speech bubble (same card, "bubble"),
//     with "Commits zeigen" and "Zum Projekt →" where there are any.
// Unfolded commits are part of the tree (buildTree's `expanded`), so both
// layouts place them like any other node, at level 1 too.
// Step 6 (grow.ts): the tree grows once at first sight (CSS, delays written
// here as --jt-in / --jt-len), and +/- and stufe 3 animate from the old
// drawing into the new one (FLIP). Reduced motion (`calm`): neither.
import "./journey-tree.css";
import raw from "virtual:journey";
import { reveal } from "../reveal";
import { calm } from "../motion";
import { boxIn, frameIn, frameOf, growTiming, switchTree, type Frame, type Pos } from "./grow";
import { currentLang, LANG_EVENT } from "../i18n";
import { scrollToEl } from "../scroll";
import { buildTree, dateLabel, esc, listHtml, titleOf, tr, type JNode, type JourneyData, type Lang, type NodeTyp } from "./data";
import { NodeCard, type CardMode } from "./card";
import { layoutDesktop, RADIUS, type Placed, type Run } from "./layout-desktop";
import { edgePathMobile, layoutMobile } from "./layout-mobile";

/** The mobile layout's breakpoint (journey-tree.css uses the same 699/700 px). */
const MOBILE = window.matchMedia("(max-width: 699px)");

const data = raw as JourneyData;

/** Which interaction: hover card (mouse, trackpad) or speech bubble (touch). */
const HOVER = window.matchMedia("(hover: hover)");

/** the nodes that have commits to unfold (their stufe-3 children) */
const WITH_COMMITS = new Set(data.knoten.filter((n) => n.stufe === 3 && n.parent).map((n) => n.parent!));
const byId = new Map(data.knoten.map((n) => [n.id, n]));

/** `npm run dev`: what's missing (a date that says "fehlt") shows up, marked like elsewhere on /me (.is-dev) */
const DEV = import.meta.env.DEV;

// --- shapes (concept #6, #7): project = circle, phase = diamond, milestone = a
// manga burst, version = small filled circle, branch hub = square; "vor Git"
// = dashed outline plus the badge in the label ---------------------------------

function shape(typ: NodeTyp, r = RADIUS[typ]): string {
  switch (typ) {
    case "phase":
      return `<path class="jt-shape" d="M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z"/>`;
    case "meilenstein": {
      // 10 spikes, alternating outer radius r and inner radius r/2
      const pts = Array.from({ length: 20 }, (_, i) => {
        const a = (i * Math.PI) / 10 - Math.PI / 2;
        const rr = i % 2 ? r * 0.55 : r;
        return `${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`;
      });
      return `<polygon class="jt-shape" points="${pts.join(" ")}"/>`;
    }
    case "ast":
      return `<rect class="jt-shape" x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}"/>`;
    default: // projekt, version, commit
      return `<circle class="jt-shape" r="${r}"/>`;
  }
}

// --- one node: shape plus label. The label's pieces (title, date lines,
// badge; on a hanging label also the branch tag) come positioned from the
// layout, in the label's own frame; for a hanging label that frame is turned
// 90° clockwise under the node. -------------------------------------------------

function run(q: Run): string {
  switch (q.kind) {
    case "title":
      return `<text class="jt-title" x="${q.x}" y="${q.y}">${esc(q.text)}</text>`;
    case "date":
      return `<text class="jt-date" x="${q.x}" y="${q.y}">${esc(q.text)}</text>`;
    case "missing": // the data says "fehlt": marked in dev, nothing live
      return DEV ? `<text class="jt-date is-dev" x="${q.x}" y="${q.y}">${esc(q.text)}</text>` : "";
    case "badge":
    case "tag":
      return (
        `<g class="jt-${q.kind}"><rect x="${q.x}" y="${q.y - 11}" width="${q.w}" height="14" rx="2"/>` +
        `<text x="${q.x + q.w / 2}" y="${q.y}">${esc(q.text)}</text></g>`
      );
  }
}

// a node is a button: its name is title + date (the label's text is hidden
// from screen readers, it would only repeat that); aria-expanded where it
// has commits to unfold
function node(p: Placed, lang: Lang, expanded: ReadonlySet<string>, delay: number): string {
  const n = p.t.node;
  const cls = `jt-node jt-node--${n.typ}${n.badge ? " jt-node--pregit" : ""}`;
  const l = p.label;
  const frame = `translate(${l.x} ${l.y})${l.turned ? " rotate(90)" : ""}`;
  const name = [titleOf(n, lang), dateLabel(n, lang)].filter(Boolean).join(", ");
  const exp = WITH_COMMITS.has(n.id) ? ` aria-expanded="${expanded.has(n.id)}"` : "";
  return (
    `<g class="${cls}" data-id="${esc(n.id)}" data-depth="${p.t.depth}" style="--jt-in:${delay.toFixed(2)}s" tabindex="0" role="button" aria-label="${esc(name)}"${exp}>` +
    `<g transform="translate(${p.x} ${p.y})">${shape(n.typ, p.r)}</g>` +
    `<g class="jt-label" transform="${frame}" aria-hidden="true">${l.runs.map(run).join("")}</g></g>`
  );
}

// --- edges: down from the parent, along a bus, down into the child; one path
// per child, pathLength 1 so the first growth can draw it with stroke-dashoffset

function edgePath(p: Placed): string {
  const q = p.parent!;
  return `M${q.x} ${q.y + q.r}V${p.busY}H${p.x}V${p.y - p.r}`;
}

// the branch label ("Java", "SQL", …) on the drop into the child, below the bus
function tag(p: Placed, delay: number): string {
  const g = p.tag;
  if (!g) return "";
  return (
    `<g class="jt-tag" data-to="${esc(p.t.node.id)}" style="--jt-in:${delay.toFixed(2)}s"><rect x="${g.x - g.w / 2}" y="${g.y - 7}" width="${g.w}" height="14" rx="2"/>` +
    `<text x="${g.x}" y="${g.y + 3.5}">${esc(g.text)}</text></g>`
  );
}

/**
 * The tree as SVG, plus every node's place (for the switch animation, grow.ts);
 * `mobileWidth`: the container's width on mobile (the git-log layout fills it), null on desktop.
 */
function svg(level: 1 | 2, expanded: ReadonlySet<string>, lang: Lang, mobileWidth: number | null): { html: string; pos: Map<string, Pos>; width: number } {
  const tree = buildTree(data.knoten, { level, expanded });
  const mobile = mobileWidth !== null;
  const { nodes, width, height } = mobile ? layoutMobile(tree, lang, mobileWidth) : layoutDesktop(tree, lang);
  const kids = nodes.filter((p) => p.parent);
  const pos = new Map(nodes.map((p) => [p.t.node.id, { x: p.x, y: p.y, r: p.r, parent: p.parent?.t.node.id ?? null }]));
  // first sight (CSS): each edge grows from its parent's row to its child's,
  // the node pops when it's reached, the branch tag shows once the edge is there
  const time = growTiming(nodes.map((p) => p.y));
  const edgeOf = (p: Placed) => {
    const { delay, len } = time.edge(p.parent!.y, p.y);
    return (
      `<path class="jt-edge" data-to="${esc(p.t.node.id)}" pathLength="1" style="--jt-in:${delay.toFixed(2)}s;--jt-len:${len.toFixed(2)}s" ` +
      `d="${mobile ? edgePathMobile(p) : edgePath(p)}"/>`
    );
  };
  const html = (
    `<svg class="jt-svg${mobile ? " jt-svg--m" : ""}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" ` +
    `style="max-width:${width}px" focusable="false">` +
    `<g class="jt-edges" aria-hidden="true">${kids.map(edgeOf).join("")}</g>` +
    `<g class="jt-tags" aria-hidden="true">${kids.map((p) => tag(p, time.node(p.y) - 0.1)).join("")}</g>` +
    `<g class="jt-nodes">${nodes.map((p) => node(p, lang, expanded, time.node(p.y))).join("")}</g>` +
    `</svg>`
  );
  return { html, pos, width };
}

// the key to the shapes, under the tree
function legend(lang: Lang): string {
  const item = (typ: NodeTyp, key: Parameters<typeof tr>[1], extra = "") =>
    `<li><svg viewBox="-15 -15 30 30" width="22" height="22" aria-hidden="true" focusable="false">` +
    `<g class="jt-node jt-node--${typ}${extra}">${shape(typ)}</g></svg>${esc(tr(lang, key))}</li>`;
  return (
    item("meilenstein", "jtree.legend.meilenstein") +
    item("phase", "jtree.legend.phase") +
    item("projekt", "jtree.legend.projekt") +
    item("version", "jtree.legend.version") +
    item("projekt", "jtree.preGit", " jt-node--pregit")
  );
}

/** Runs `fn` once the next frame has been painted (so a click's own frame stays short); returns its cancel. */
function afterPaint(fn: () => void): () => void {
  let t = 0;
  const raf = requestAnimationFrame(() => (t = window.setTimeout(fn, 0)));
  return () => (cancelAnimationFrame(raf), clearTimeout(t));
}

/** Runs `fn` when the browser has nothing else to do (Safari has no requestIdleCallback). */
const whenIdle = (fn: () => void) =>
  typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout: 1000 }) : setTimeout(fn, 200);

/** svg() per state: +/- goes back and forth between the same few drawings, and the next one is laid out ahead (warm()) */
const drawings = new Map<string, ReturnType<typeof svg>>();
function svgCached(level: 1 | 2, expanded: ReadonlySet<string>, lang: Lang, mobileWidth: number | null) {
  const key = `${level}|${lang}|${mobileWidth}|${[...expanded].sort().join(",")}`;
  let d = drawings.get(key);
  if (!d) {
    if (drawings.size >= 12) drawings.clear();
    drawings.set(key, (d = svg(level, expanded, lang, mobileWidth)));
  }
  return d;
}

export function mountJourneyTree(host: HTMLElement) {
  const list = host.querySelector<HTMLUListElement>(".jtree-list");
  if (!list) return;

  // the switch sits at the tree's top right corner; one toggle button, so its
  // label stays the same and aria-pressed says the state (pressed = level 2)
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "jtree-toggle";
  const canvas = document.createElement("div");
  canvas.className = "jtree-canvas";
  const keyList = document.createElement("ul");
  keyList.className = "jtree-legend";
  keyList.setAttribute("aria-hidden", "true"); // the list carries the same facts for screen readers
  host.prepend(toggle);
  host.append(canvas, keyList);
  host.classList.add("jtree--js");

  let level: 1 | 2 = 1;
  const expanded = new Set<string>(); // nodes whose commits are unfolded
  let drawnWidth = 0; // the width the mobile graph was laid out for
  let drawnPos = new Map<string, Pos>(); // where the current drawing's nodes are
  let drawnLang: Lang | null = null; // the language the legend was written in
  let quiet = false; // focus handed back to a node (Esc, close, redraw): no new tip from focusin
  let cancelList = () => {}; // the screen-reader list's pending rebuild (after the paint)
  const card = new NodeCard(host);
  let cancelSettle = () => {}; // the pending focus/card placement before the paint
  let refocusing: string | null = null; // the node the focus goes back to there
  /**
   * `animate`: +/- and stufe 3 play from the old drawing into the new one (grow.ts); language, resize: at once.
   * A click's work is kept short so its frame is painted soon (INP): the old
   * drawing is read first, then everything is written, and nothing in the
   * click itself forces a layout. The new drawing's place on screen is worked
   * out (frameIn), the focus goes back and the card is placed in the next
   * frame right before its paint (one layout for all of it), the legend only
   * changes with the language, and the screen-reader list is rebuilt just
   * after the paint (it's hidden, nobody sees it late).
   */
  const draw = (animate = false) => {
    const lang = currentLang();
    // the focus sits on a node: back onto the same node after redrawing
    // (or is still to go back there: a second redraw within the same frame)
    const focused = refocusing ?? (document.activeElement as Element | null)?.closest?.(".jt-node")?.getAttribute("data-id");
    // the old drawing as it is on screen, before it's replaced (only once the
    // tree has grown in: before that nobody has seen it)
    const oldSvg = canvas.querySelector<SVGSVGElement>(".jt-svg");
    const old: Frame | null = animate && !calm && oldSvg && host.classList.contains("is-in") ? frameOf(oldSvg, drawnPos) : null;
    const box = animate ? canvas.getBoundingClientRect() : null;
    drawnWidth = canvas.clientWidth;
    const drawn = svgCached(level, expanded, lang, MOBILE.matches ? Math.max(240, drawnWidth) : null);
    canvas.innerHTML = drawn.html;
    drawnPos = drawn.pos;
    toggle.setAttribute("aria-pressed", String(level === 2));
    toggle.innerHTML = `<span aria-hidden="true">${level === 1 ? "+" : "−"}</span>`;
    if (lang !== drawnLang) {
      drawnLang = lang;
      keyList.innerHTML = legend(lang);
      toggle.setAttribute("aria-label", tr(lang, "jtree.more"));
      toggle.title = tr(lang, "jtree.more");
    }
    cancelList();
    const writeList = () => (list.innerHTML = listHtml(buildTree(data.knoten, { level, expanded }), lang));
    if (animate) cancelList = afterPaint(writeList);
    else writeList();
    // the card: an open one follows its node (new text, new place), or closes
    // when the node is gone; the refocused node gets its tip as focusin gave it
    const refocused = focused ? nodeEl(focused) : null;
    let follow: [string, CardMode] | null = null;
    if (refocused && HOVER.matches && !(card.open && card.mode !== "tip" && card.nodeId === focused)) follow = [focused!, "tip"];
    else if (card.open) {
      if (nodeEl(card.nodeId!)) follow = [card.nodeId!, card.mode];
      else closeCard();
    }
    const refocus = () => {
      quiet = true; // the card is settled here, not by focusin
      refocused?.focus({ preventScroll: true });
      quiet = false;
    };
    cancelSettle();
    refocusing = null;
    if (!box) {
      // language, resize: at once, measured
      refocus();
      if (follow) openCard(...follow);
    } else {
      // a click: the card filled now (render.ts and card.ts see it open), placed
      // at the node's final place before the paint; the switch starts now
      const now = frameIn(canvas.querySelector<SVGSVGElement>(".jt-svg")!, box, !MOBILE.matches, drawn.width, drawnPos);
      if (follow) openCard(follow[0], follow[1], false);
      if (old) switchTree(old, now);
      const id = follow?.[0];
      refocusing = refocused ? focused! : null;
      const raf = requestAnimationFrame(() => {
        refocusing = null;
        if (refocused?.isConnected) refocus();
        if (id && card.nodeId === id && nodeEl(id)) {
          card.place(boxIn(now, id));
          // the pointer "moved" (the drawing changed under it) while the focus
          // was away: a keyboard tip stays, as it did with the focus never gone
          if (card.mode === "tip" && nodeEl(id)!.matches(":focus-visible")) cancelClose();
        }
      });
      cancelSettle = () => cancelAnimationFrame(raf);
    }
    warm(level === 1 ? 2 : 1, expanded); // what +/- will draw next
  };
  /** lays out a drawing the next click may need, while the page is idle (so the click doesn't) */
  const warm = (lvl: 1 | 2, exp: ReadonlySet<string>) => {
    const lang = currentLang();
    const width = MOBILE.matches ? Math.max(240, drawnWidth) : null;
    whenIdle(() => svgCached(lvl, exp, lang, width));
  };

  // --- the info card (step 4) ---------------------------------------------

  const nodeEl = (id: string) => canvas.querySelector<SVGGElement>(`.jt-node[data-id="${CSS.escape(id)}"]`);
  const panelOf = (n: JNode) => (n.panelId ? document.querySelector<HTMLElement>(`#projekte [data-panel="${CSS.escape(n.panelId)}"]`) : null);

  let closeTimer = 0;
  const cancelClose = () => (clearTimeout(closeTimer), (closeTimer = 0));
  /** a tip closes a moment after the pointer/focus left node and card (so the pointer can cross the gap) */
  const closeSoon = () => {
    if (!card.open || card.mode !== "tip") return;
    cancelClose();
    closeTimer = window.setTimeout(closeCard, 250);
  };
  function closeCard() {
    cancelClose();
    if (card.nodeId) nodeEl(card.nodeId)?.removeAttribute("aria-describedby");
    card.hide();
  }
  /** Opens (or refreshes) the card on node `id`; false when there's nothing to show. `place` false: draw() places it. */
  function openCard(id: string, mode: CardMode, place = true): boolean {
    const n = byId.get(id);
    const g = nodeEl(id);
    if (!n || !g) return false;
    cancelClose();
    if (card.nodeId && card.nodeId !== id) nodeEl(card.nodeId)?.removeAttribute("aria-describedby");
    const ok = card.show(n, place ? (g.querySelector(".jt-shape") ?? g) : null, {
      data, lang: currentLang(), hasCommits: WITH_COMMITS.has(id), expanded: expanded.has(id), panel: panelOf(n),
    }, mode);
    if (ok && mode === "tip") g.setAttribute("aria-describedby", card.el.id);
    else g.removeAttribute("aria-describedby");
    // a node with commits: its card is open, the next thing may be unfolding them
    if (WITH_COMMITS.has(id)) {
      const next = new Set(expanded);
      if (!next.delete(id)) next.add(id);
      warm(level, next);
    }
    return ok;
  }
  const toggleCommits = (id: string) => {
    if (expanded.has(id)) expanded.delete(id);
    else expanded.add(id);
    draw(true); // stufe 3 grows out of its node (grow.ts)
  };

  /** A click/tap or Enter/Space on a node; `keyboard`: then the focus goes into a card that opens as a dialog. */
  const activate = (id: string, keyboard: boolean) => {
    if (HOVER.matches) {
      if (WITH_COMMITS.has(id)) {
        toggleCommits(id); // the tip (if open) stays and follows the node
        if (!card.open) openCard(id, "tip");
        return;
      }
      if (card.nodeId === id && card.mode === "pinned") return closeCard();
      if (openCard(id, "pinned") && keyboard) card.focusables()[0]?.focus();
      return;
    }
    if (card.nodeId === id) return closeCard();
    if (openCard(id, "bubble") && keyboard) card.focusables()[0]?.focus();
  };

  const nodeOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<SVGGElement>(".jt-node") : null);

  // hover: the tip, while the pointer is on a node or on the card
  canvas.addEventListener("pointerover", (e) => {
    const g = nodeOf(e.target);
    if (!g || !HOVER.matches || e.pointerType === "touch") return;
    cancelClose();
    if (card.mode !== "tip" && card.open) return; // a pinned card stays put
    if (card.nodeId !== g.dataset.id) openCard(g.dataset.id!, "tip");
  });
  // …and closes soon after the pointer is anywhere else. Watched on the whole
  // document rather than as pointerout of the node: a redraw (unfolding)
  // replaces the node under the pointer, and the old one sends nothing.
  // A tip the keyboard opened (:focus-visible) doesn't care about the mouse.
  document.addEventListener("pointerover", (e) => {
    if (!card.open || card.mode !== "tip" || e.pointerType === "touch") return;
    const own = nodeEl(card.nodeId!);
    if (card.el.contains(e.target as Node) || own?.contains(e.target as Node)) return cancelClose();
    if (!own?.matches(":focus-visible")) closeSoon();
  });

  // focus: the same tip for the keyboard
  const focusNode = (id: string) => {
    quiet = true;
    nodeEl(id)?.focus();
    quiet = false;
  };
  canvas.addEventListener("focusin", (e) => {
    const g = nodeOf(e.target);
    if (!g || !HOVER.matches || quiet) return;
    if (card.open && card.mode !== "tip" && card.nodeId === g.dataset.id) return;
    openCard(g.dataset.id!, "tip");
  });
  // the focus left node and card (only that pair counts): a tip closes after
  // the delay; a pinned card / bubble closes when the focus went somewhere
  // else on the page (a click on nothing is the pointerdown below)
  host.addEventListener("focusout", (e) => {
    if (!card.open) return;
    const own = nodeEl(card.nodeId!);
    const on = (x: EventTarget | null) => x instanceof Node && (card.el.contains(x) || !!own?.contains(x));
    if (!on(e.target) || on(e.relatedTarget)) return;
    if (card.mode === "tip") closeSoon();
    else if (e.relatedTarget) closeCard();
  });

  canvas.addEventListener("click", (e) => {
    const g = nodeOf(e.target);
    if (g) activate(g.dataset.id!, e.detail === 0); // detail 0: a click from the keyboard
  });
  canvas.addEventListener("keydown", (e) => {
    const g = nodeOf(e.target);
    if (!g) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate(g.dataset.id!, true);
    } else if (e.key === "Tab" && !e.shiftKey && HOVER.matches && card.nodeId === g.dataset.id) {
      // Tab from a node whose card has something to use ("Zum Projekt →", a
      // commit link): into the card, pinned, so it's a dialog now
      if (!card.el.querySelector('[data-act="project"], a[href]')) return;
      if (card.mode === "tip") openCard(g.dataset.id!, "pinned");
      const first = card.focusables().find((b) => !b.classList.contains("jc-close"));
      if (!first) return;
      e.preventDefault();
      first.focus();
    }
  });

  // in the card: its buttons; Tab off its ends goes back into the tree, after/at its node
  card.el.addEventListener("click", (e) => {
    const act = (e.target as Element).closest<HTMLElement>("[data-act]")?.dataset.act;
    const id = card.nodeId;
    if (!act || !id) return;
    const fromKeyboard = card.el.contains(document.activeElement);
    if (act === "close") {
      closeCard();
      if (fromKeyboard) focusNode(id);
    } else if (act === "commits") {
      closeCard();
      toggleCommits(id);
      if (fromKeyboard) focusNode(id);
    } else if (act === "project") {
      const panel = panelOf(byId.get(id)!);
      closeCard();
      if (!panel) return;
      scrollToEl(panel);
      // the keyboard lands there too (without a second jump)
      if (!panel.hasAttribute("tabindex")) panel.setAttribute("tabindex", "-1");
      panel.focus({ preventScroll: true });
    }
  });
  card.el.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !card.nodeId) return;
    const items = card.focusables();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const nodes = [...canvas.querySelectorAll<SVGGElement>(".jt-node")];
    const own = nodeEl(card.nodeId);
    if (!own) return;
    if (!e.shiftKey && at === items.length - 1) {
      e.preventDefault();
      closeCard();
      (nodes[nodes.indexOf(own) + 1] ?? own).focus();
    } else if (e.shiftKey && at === 0) {
      e.preventDefault();
      own.focus();
    }
  });

  // Esc closes (and gives the focus back to the node); a click elsewhere closes too
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !card.open) return;
    const id = card.nodeId!;
    const inside = card.el.contains(document.activeElement) || nodeEl(id)?.contains(document.activeElement);
    closeCard();
    if (inside) focusNode(id);
  });
  document.addEventListener("pointerdown", (e) => {
    if (card.open && !card.el.contains(e.target as Node) && !nodeOf(e.target)) closeCard();
  });
  // hover ↔ touch (a tablet docks a mouse): the other behaviour, from closed
  HOVER.addEventListener("change", closeCard);

  // a native button: Enter and Space click it, the focus stays on it
  toggle.addEventListener("click", () => {
    level = level === 1 ? 2 : 1;
    draw(true);
  });
  document.addEventListener(LANG_EVENT, () => draw());
  // across 700 px (resize, rotating): the other layout; mobile starts at level 1 again (concept #16)
  MOBILE.addEventListener("change", () => {
    if (MOBILE.matches) level = 1;
    draw();
  });
  // on mobile the labels wrap to the width: relayout when it changes (once per frame)
  let pending = 0;
  new ResizeObserver(() => {
    if (pending || !MOBILE.matches) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      if (canvas.clientWidth !== drawnWidth) draw();
    });
  }).observe(canvas);
  draw();
  // comes in once, like the panels, and the tree grows as it does (journey-tree.css);
  // reduced motion: reveal() does nothing, all there at once
  reveal([host], { threshold: 0.1 });
}
