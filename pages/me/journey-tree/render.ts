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
// Later steps hook in here: step 4 (cards, unfolding commits: `expanded` in
// draw()), step 6 (growing: the data-depth / data-to attributes below).
import "./journey-tree.css";
import raw from "virtual:journey";
import { reveal } from "../reveal";
import { currentLang, LANG_EVENT } from "../i18n";
import { buildTree, esc, listHtml, tr, type JourneyData, type Lang, type NodeTyp } from "./data";
import { layoutDesktop, RADIUS, type Placed, type Run } from "./layout-desktop";
import { edgePathMobile, layoutMobile } from "./layout-mobile";

/** The mobile layout's breakpoint (journey-tree.css uses the same 699/700 px). */
const MOBILE = window.matchMedia("(max-width: 699px)");

const data = raw as JourneyData;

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

function node(p: Placed): string {
  const n = p.t.node;
  const cls = `jt-node jt-node--${n.typ}${n.badge ? " jt-node--pregit" : ""}`;
  const l = p.label;
  const frame = `translate(${l.x} ${l.y})${l.turned ? " rotate(90)" : ""}`;
  return (
    `<g class="${cls}" data-id="${esc(n.id)}" data-depth="${p.t.depth}">` +
    `<g transform="translate(${p.x} ${p.y})">${shape(n.typ, p.r)}</g>` +
    `<g class="jt-label" transform="${frame}">${l.runs.map(run).join("")}</g></g>`
  );
}

// --- edges: down from the parent, along a bus, down into the child; one path
// per child (step 6 can draw each with stroke-dashoffset) --------------------

function edge(p: Placed): string {
  const q = p.parent!;
  return `<path class="jt-edge" data-to="${esc(p.t.node.id)}" d="M${q.x} ${q.y + q.r}V${p.busY}H${p.x}V${p.y - p.r}"/>`;
}

// the branch label ("Java", "SQL", …) on the drop into the child, below the bus
function tag(p: Placed): string {
  const g = p.tag;
  if (!g) return "";
  return (
    `<g class="jt-tag"><rect x="${g.x - g.w / 2}" y="${g.y - 7}" width="${g.w}" height="14" rx="2"/>` +
    `<text x="${g.x}" y="${g.y + 3.5}">${esc(g.text)}</text></g>`
  );
}

/** The tree as SVG; `mobileWidth`: the container's width on mobile (the git-log layout fills it), null on desktop. */
function svg(level: 1 | 2, lang: Lang, mobileWidth: number | null): string {
  const tree = buildTree(data.knoten, { level });
  const mobile = mobileWidth !== null;
  const { nodes, width, height } = mobile ? layoutMobile(tree, lang, mobileWidth) : layoutDesktop(tree, lang);
  const kids = nodes.filter((p) => p.parent);
  const edgeOf = mobile
    ? (p: Placed) => `<path class="jt-edge" data-to="${esc(p.t.node.id)}" d="${edgePathMobile(p)}"/>`
    : edge;
  return (
    `<svg class="jt-svg${mobile ? " jt-svg--m" : ""}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" ` +
    `style="max-width:${width}px" aria-hidden="true" focusable="false">` +
    `<g class="jt-edges">${kids.map(edgeOf).join("")}</g>` +
    `<g class="jt-tags">${kids.map(tag).join("")}</g>` +
    `<g class="jt-nodes">${nodes.map(node).join("")}</g>` +
    `</svg>`
  );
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
  let drawnWidth = 0; // the width the mobile graph was laid out for
  const draw = () => {
    const lang = currentLang();
    drawnWidth = canvas.clientWidth;
    canvas.innerHTML = svg(level, lang, MOBILE.matches ? Math.max(240, drawnWidth) : null);
    list.innerHTML = listHtml(buildTree(data.knoten, { level }), lang);
    keyList.innerHTML = legend(lang);
    toggle.setAttribute("aria-pressed", String(level === 2));
    toggle.setAttribute("aria-label", tr(lang, "jtree.more"));
    toggle.title = tr(lang, "jtree.more");
    toggle.innerHTML = `<span aria-hidden="true">${level === 1 ? "+" : "−"}</span>`;
  };
  // a native button: Enter and Space click it, the focus stays on it
  toggle.addEventListener("click", () => {
    level = level === 1 ? 2 : 1;
    draw();
  });
  document.addEventListener(LANG_EVENT, draw);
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
  // comes in once, like the panels (reduced motion: reveal() does nothing)
  reveal([host], { threshold: 0.1 });
}
