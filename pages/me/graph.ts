// A small, generic graph renderer for the X-ray layer of #projekte
// (konzept-projekte.md 7a–7f): data in (GraphSpec), markup out. It knows
// nothing about a particular project; graphs.ts turns each JSON from
// data/graphs/ into a GraphSpec.
//
// The markup is one list of nodes that CSS shows two ways (graph.css):
// - from 700 px on: a layered graph. Every node button sits at a computed
//   spot (left in %, top in rows), the edges are an SVG behind them in the
//   same coordinates (viewBox x = 0..100, y = rows, stretched to the box,
//   strokes kept thin with non-scaling-stroke). Nothing is measured.
// - under 700 px: a vertical tree. The SVG goes, the buttons fall back into
//   the list, indented by their layer; each node names its edge targets.
// Both from the same DOM, so a resize never re-renders (only CSS changes).
//
// Opening: every node is a <button aria-expanded aria-controls> with its
// detail list right after it in the same <li>. On desktop the open details
// stack under the graph, in the tree they sit under their node.
//
// Step 5 (effects) will draw the graph edge by edge and pop the nodes in;
// for that every edge is its own <path class="graph-edge"> and every node
// its own <li class="graph-node">, both with data-ids and an order (--i).
// Nothing animates here.
import "./graph.css";
import { tHtml, type Key } from "./i18n";

/** A marker in front of a detail line, e.g. "tested under load" or "unique index". */
export type GraphMark = {
  /** the visible sign (hidden from screen readers, they get `key`) */
  symbol: string;
  /** dictionary key of what the mark means (screen readers, legend) */
  key: Key;
  /** in the accent colour */
  hot?: boolean;
};

/** One line of a node's detail list; one level of nesting (e.g. table → indexes). */
export type GraphItem = {
  /** shown verbatim (code font): a route, a table, an index */
  text: string;
  /** smaller text after it, verbatim (e.g. an index's columns) */
  sub?: string;
  mark?: GraphMark;
  items?: GraphItem[];
};

export type GraphNode = {
  id: string;
  /** a name, shown verbatim */
  label: string;
  /** the badge number ("Chat · 18"); its unit is GraphSpec.countKey */
  count?: number;
  /** what opens under the node; without items the node is a plain label */
  items?: GraphItem[];
  /** a marker in front of the label, e.g. "external package"; the node gets a dashed outline */
  mark?: GraphMark;
};

export type GraphEdge = {
  from: string;
  to: string;
  /** drawn thicker the bigger it is (e.g. number of foreign keys); default 1 */
  weight?: number;
};

export type GraphSpec = {
  /** unique on the page, used for element ids */
  id: string;
  /** dictionary key: what the graph shows (aria-label of the whole figure) */
  labelKey: Key;
  /** dictionary key: the unit of node counts ("Routen", "Tabellen") */
  countKey?: Key;
  /** dictionary key: the word in front of a node's edge targets in the tree ("importiert") */
  edgeKey: Key;
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** at most this many nodes side by side; longer layers wrap (default 5) */
  maxPerRow?: number;
  /** lines under the graph; `html` is trusted markup built by graphs.ts */
  legend?: { mark?: GraphMark; html: string }[];
};

// --- layout ---------------------------------------------------------------

/** A node's place: row (0 = top) and x in % of the width; `layer` for the tree indent. */
type Place = { row: number; x: number; layer: number };

/**
 * Layered layout, deterministic, no library:
 * 1. rank = longest path to a node without outgoing edges (sinks at the
 *    bottom, so every edge points down; cycles are cut where DFS meets them)
 * 2. layers from the highest rank down; nodes without any edge get their own
 *    last layer, so the wired part stays compact
 * 3. within a layer: order by the mean x of the neighbours above
 *    (barycenter, one sweep), ties by data order
 * 4. a layer longer than maxPerRow wraps into several rows
 */
function layout(spec: GraphSpec): { places: Map<string, Place>; rows: number; cols: number } {
  const ids = spec.nodes.map((n) => n.id);
  const index = new Map(ids.map((id, i) => [id, i]));
  const out = new Map<string, string[]>(ids.map((id) => [id, []]));
  const into = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const e of spec.edges) {
    if (!index.has(e.from) || !index.has(e.to) || e.from === e.to) continue;
    out.get(e.from)!.push(e.to);
    into.get(e.to)!.push(e.from);
  }

  // 1. longest path to a sink (memoised DFS; a node on the stack counts as 0 = cut cycle)
  const rank = new Map<string, number>();
  const onStack = new Set<string>();
  const rankOf = (id: string): number => {
    if (rank.has(id)) return rank.get(id)!;
    if (onStack.has(id)) return 0;
    onStack.add(id);
    let r = 0;
    for (const to of out.get(id)!) r = Math.max(r, rankOf(to) + 1);
    onStack.delete(id);
    rank.set(id, r);
    return r;
  };
  ids.forEach(rankOf);

  // 2. layers, top = highest rank; the unconnected ones last
  const loose = ids.filter((id) => !out.get(id)!.length && !into.get(id)!.length);
  const wired = ids.filter((id) => !loose.includes(id));
  const top = Math.max(0, ...wired.map((id) => rank.get(id)!));
  const layers: string[][] = [];
  for (let r = top; r >= 0; r--) {
    const layer = wired.filter((id) => rank.get(id) === r);
    if (layer.length) layers.push(layer);
  }
  if (loose.length) layers.push(loose);

  // 3. + 4. order each layer under its neighbours above, then wrap into rows
  const cols = Math.min(spec.maxPerRow ?? 5, Math.max(...layers.map((l) => l.length)));
  const places = new Map<string, Place>();
  let row = 0;
  layers.forEach((layer, li) => {
    const bary = (id: string) => {
      const xs = into.get(id)!.map((p) => places.get(p)?.x).filter((x): x is number => x !== undefined);
      return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 50;
    };
    const sorted = [...layer].sort((a, b) => bary(a) - bary(b) || index.get(a)! - index.get(b)!);
    for (let start = 0; start < sorted.length; start += cols) {
      const chunk = sorted.slice(start, start + cols);
      // centred: a short row sits in the middle of the full grid
      const offset = (cols - chunk.length) / 2;
      // tree indent: by layer; the unconnected ones back at the trunk
      const depth = loose.length && li === layers.length - 1 ? 0 : li;
      chunk.forEach((id, i) => places.set(id, { row, x: ((offset + i + 0.5) / cols) * 100, layer: depth }));
      row++;
    }
  });
  return { places, rows: row, cols };
}

// --- markup ---------------------------------------------------------------

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ESC[c]);

/** A dictionary text that follows the language switch (applyLang swaps [data-i18n]); also for legends in graphs.ts. */
export const i18n = (key: Key) => `<span data-i18n="${key}">${tHtml(key)}</span>`;

// long paths may wrap after a slash (narrow tree) instead of anywhere
const breakable = (s: string) => esc(s).replace(/\//g, "/<wbr>");

const markHtml = (m: GraphMark) =>
  `<span class="graph-mark${m.hot ? " is-hot" : ""}" aria-hidden="true">${m.symbol}</span><span class="graph-sr" data-i18n="${m.key}">${tHtml(m.key)}</span>`;

// `gap`: some sibling has a mark, so an unmarked line keeps the mark's room (aligned)
function itemHtml(it: GraphItem, gap: boolean): string {
  const hot = it.mark?.hot ? " is-hot" : "";
  const mark = it.mark ? markHtml(it.mark) : gap ? `<span class="graph-mark" aria-hidden="true"></span>` : "";
  const sub = it.sub ? ` <small class="graph-item-sub">${esc(it.sub)}</small>` : "";
  const kids = it.items?.length ? `<ul>${itemsHtml(it.items)}</ul>` : "";
  return `<li class="graph-item${hot}">${mark}<code>${breakable(it.text)}</code>${sub}${kids}</li>`;
}

const itemsHtml = (items: GraphItem[]) => {
  const gap = items.some((i) => i.mark);
  return items.map((i) => itemHtml(i, gap)).join("");
};

/** "Chat · 18" plus the unit for screen readers (and the detail heading). */
function badgeHtml(spec: GraphSpec, n: GraphNode, unitVisible: boolean) {
  const mark = n.mark ? markHtml(n.mark) : "";
  if (n.count === undefined) return `${mark}${esc(n.label)}`;
  const unit = spec.countKey ? `<span class="${unitVisible ? "graph-unit" : "graph-sr"}"> ${i18n(spec.countKey)}</span>` : "";
  return `${mark}<span class="graph-name">${esc(n.label)}</span> <span class="graph-count">· ${n.count}${unit}</span>`;
}

/** Edge thickness in px: 1.25 for weight 1, up to 4 for the heaviest edge. */
const strokeFor = (w: number, max: number) => (max <= 1 ? 1.5 : 1.25 + 2.75 * Math.sqrt((w - 1) / (max - 1)));

/** The whole graph as markup (one <figure>); wire it up with initGraph(). */
export function graphHtml(spec: GraphSpec): string {
  const { places, rows, cols } = layout(spec);
  const labels = new Map(spec.nodes.map((n) => [n.id, n.label]));
  const edges = spec.edges.filter((e) => places.has(e.from) && places.has(e.to) && e.from !== e.to);
  const maxW = Math.max(1, ...edges.map((e) => e.weight ?? 1));

  // edges: from the centre of one node down to the centre of the other (the
  // opaque buttons cover the ends), an S-curve with vertical tangents
  const paths = edges.map((e, i) => {
    const a = places.get(e.from)!, b = places.get(e.to)!;
    const y1 = a.row + 0.5, y2 = b.row + 0.5, ym = (y1 + y2) / 2;
    const d = `M${a.x.toFixed(2)},${y1} C${a.x.toFixed(2)},${ym} ${b.x.toFixed(2)},${ym} ${b.x.toFixed(2)},${y2}`;
    const w = strokeFor(e.weight ?? 1, maxW).toFixed(2);
    return `<path class="graph-edge" d="${d}" style="--i:${i};stroke-width:${w}px" data-from="${esc(e.from)}" data-to="${esc(e.to)}"/>`;
  });

  // nodes in reading order (row by row, left to right): tab order and tree order
  const ordered = [...spec.nodes].sort((a, b) => {
    const pa = places.get(a.id)!, pb = places.get(b.id)!;
    return pa.row - pb.row || pa.x - pb.x;
  });
  const nodes = ordered.map((n, i) => {
    const p = places.get(n.id)!;
    const detailId = `graph-${spec.id}-${n.id}`;
    // where its edges go, as text: shown in the tree, read out on desktop
    const targets = edges.filter((e) => e.from === n.id).map((e) => `${esc(labels.get(e.to)!)}${(e.weight ?? 1) > 1 ? ` (${e.weight})` : ""}`);
    const to = targets.length ? `<span class="graph-to"><span aria-hidden="true">→ </span>${i18n(spec.edgeKey)}: ${targets.join(", ")}</span>` : "";
    const style = `--i:${i};--x:${p.x.toFixed(2)};--row:${p.row};--depth:${p.layer}`;
    const head = n.items?.length
      ? `<button type="button" class="graph-btn" aria-expanded="false" aria-controls="${detailId}">${badgeHtml(spec, n, false)}</button>`
      : `<span class="graph-btn">${badgeHtml(spec, n, false)}</span>`;
    const detail = n.items?.length
      ? `<div class="graph-detail" id="${detailId}" hidden><p class="graph-detail-title">${badgeHtml(spec, n, true)}</p><ul class="graph-items">${itemsHtml(n.items)}</ul></div>`
      : "";
    return `<li class="graph-node${n.mark ? " is-marked" : ""}" data-id="${esc(n.id)}" style="${style}">${head}${to}${detail}</li>`;
  });

  const legend = spec.legend?.length
    ? `<ul class="graph-legend">${spec.legend.map((l) => `<li>${l.mark ? `<span class="graph-mark${l.mark.hot ? " is-hot" : ""}" aria-hidden="true">${l.mark.symbol}</span> ` : ""}${l.html}</li>`).join("")}</ul>`
    : "";

  return `<figure class="graph" data-graph="${esc(spec.id)}" style="--rows:${rows};--cols:${cols}" role="group" aria-label="${tHtml(spec.labelKey)}" data-i18n-attr="aria-label:${spec.labelKey}">
    <div class="graph-stage" aria-hidden="true">
      <svg class="graph-edges" viewBox="0 0 100 ${rows}" preserveAspectRatio="none" focusable="false">${paths.join("")}</svg>
    </div>
    <ul class="graph-nodes">${nodes.join("")}</ul>
    ${legend}
  </figure>`;
}

/** Opening and closing: one listener per figure; buttons bring Enter/Space and focus themselves. */
export function initGraph(figure: HTMLElement) {
  figure.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button.graph-btn");
    if (!btn || !figure.contains(btn)) return;
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    btn.closest(".graph-node")!.classList.toggle("is-open", open);
    const detail = document.getElementById(btn.getAttribute("aria-controls")!);
    if (detail) detail.hidden = !open;
  });
}

/** Renders `spec` into `host` (replacing what's there) and wires it up. Call once per graph. */
export function mountGraph(host: HTMLElement, spec: GraphSpec) {
  host.innerHTML = graphHtml(spec);
  initGraph(host.querySelector<HTMLElement>(":scope > .graph")!);
}
