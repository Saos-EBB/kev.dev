// Journey tree, step 6 (concept #17/#18): the tree moves when it changes.
//
// 1. Growing once, at first sight: pure CSS (journey-tree.css, "grows once"),
//    started by reveal.ts's `is-in` on .jtree. Every edge, tag and node carries
//    its own delay (--jt-in) and the edge its length in time (--jt-len), written
//    by render.ts from growTiming() below. After that nothing switches any more.
//
// 2. +/- and stufe 3 (switch()): FLIP with the Web Animations API, transform and
//    opacity only. render.ts redraws the SVG from scratch (innerHTML); before
//    that it keeps a Frame of the old drawing, afterwards switch() plays from
//    the old picture into the new one:
//      - a node in both: glides from its old place to its new one;
//      - a new node: comes out of its nearest ancestor that was already
//        there (translate + scale up + fade in);
//      - a node that's gone: the old element is kept as a "ghost" (no
//        button, no focus, no events, aria-hidden), runs back into its nearest
//        remaining ancestor and fades, and only then leaves the DOM;
//      - an edge (and its branch tag): moves along when parent and child moved
//        by the same amount (the usual case: a whole subtree shifts), else it
//        fades in as the nodes arrive. Fading rather than stroke-dashoffset:
//        a re-routed edge would have to grow from nothing while its node is
//        still flying, which looks broken; opacity is also the property the
//        brief allows here.
//    Everything ends after DUR ms; finished animations are dropped (no fill
//    forwards), so document.getAnimations() is empty again.
//
// No scroll listener, no rAF loop: the only work is per click.
// Reduced motion (motion.ts `calm`): render.ts never calls switch(), and
// reveal() doesn't set html.reveal-on, so the CSS start state never applies.

/** a node's centre and radius in the SVG's user units, and its parent's id */
export interface Pos {
  x: number;
  y: number;
  r: number;
  parent: string | null;
}

/** One drawing: the SVG element, where it sits on screen, and its nodes' positions. */
export interface Frame {
  svg: SVGSVGElement;
  left: number;
  top: number;
  /** screen px per user unit (the SVG scales down when the container is narrower) */
  k: number;
  pos: Map<string, Pos>;
}

const DUR = 340; // ms, every +/- and stufe-3 switch
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
/** first sight: the last node starts popping after this many seconds (top to bottom); +0.3 s pop ≈ 1.3 s in all */
const SPAN = 1.0;

/** Measures an SVG that is in the document. */
export function frameOf(svg: SVGSVGElement, pos: Map<string, Pos>): Frame {
  const r = svg.getBoundingClientRect();
  const vbw = svg.viewBox.baseVal.width || r.width;
  return { svg, left: r.left, top: r.top, k: r.width / vbw, pos };
}

/**
 * A drawing just written, before the browser has laid it out: where it will
 * sit, worked out from its container's box (measured before the write) rather
 * than measured, which would force a layout inside the click. The SVG is
 * `width: 100%; max-width: <its width>px` (journey-tree.css), centred on
 * desktop, at the left on mobile.
 */
export function frameIn(svg: SVGSVGElement, box: DOMRect, centred: boolean, width: number, pos: Map<string, Pos>): Frame {
  const w = Math.min(box.width, width);
  return { svg, left: box.left + (centred ? (box.width - w) / 2 : 0), top: box.top, k: w / width, pos };
}

/** a node's shape on screen in a frame (its fill box, as getBoundingClientRect would give it once it has landed) */
export function boxIn(f: Frame, id: string) {
  const p = f.pos.get(id)!;
  const x = f.left + f.k * p.x, y = f.top + f.k * p.y, r = f.k * p.r;
  return { left: x - r, right: x + r, top: y - r, bottom: y + r, width: 2 * r, height: 2 * r };
}

/**
 * First-sight delays, top to bottom by the node's y. On desktop y is the row
 * (= data-depth), so this is the stagger by depth; on mobile (git-log, one
 * node per row, depth first) depth would jump up and down, y keeps it a
 * straight top-to-bottom wave. Seconds.
 */
export function growTiming(ys: number[]) {
  const min = Math.min(...ys);
  const range = Math.max(1, Math.max(...ys) - min);
  const at = (y: number) => ((y - min) / range) * SPAN;
  return {
    /** a node pops when the wave reaches its row */
    node: (y: number) => at(y),
    /** an edge grows from its parent's row to its child's (at least 0.12 s) */
    edge: (fromY: number, toY: number) => ({ delay: at(fromY), len: Math.max(0.12, at(toY) - at(fromY)) }),
  };
}

/** the running switch, so a quick second click can cut it short */
let running: Animation[] = [];
let ghosts: SVGGElement | null = null;

/** Plays the switch from `old` (the drawing just replaced) to `now` (just drawn). */
export function switchTree(old: Frame, now: Frame) {
  // a switch during a switch: the old one stops where it is (its elements are gone anyway)
  for (const a of running) a.cancel();
  running = [];
  ghosts?.remove();
  ghosts = null;

  // screen point of a user-space point in a frame, and the offset (in `now`'s
  // user units) that shows something drawn at `u` in `now` at screen point `s`
  const screen = (f: Frame, p: { x: number; y: number }) => ({ x: f.left + f.k * p.x, y: f.top + f.k * p.y });
  const offset = (s: { x: number; y: number }, u: { x: number; y: number }) => {
    const at = screen(now, u);
    return { x: (s.x - at.x) / now.k, y: (s.y - at.y) / now.k };
  };
  const tr = (d: { x: number; y: number }, scale = 1) =>
    `translate(${d.x.toFixed(1)}px, ${d.y.toFixed(1)}px)${scale !== 1 ? ` scale(${scale})` : ""}`;
  const still = (d: { x: number; y: number }) => Math.abs(d.x) < 0.5 && Math.abs(d.y) < 0.5;
  /** the nearest ancestor of `id` (walking `from`'s parents) that `in` has */
  const ancestor = (id: string, from: Frame, inF: Frame) => {
    let p = from.pos.get(id)?.parent ?? null;
    while (p && !inF.pos.has(p)) p = from.pos.get(p)?.parent ?? null;
    return p;
  };
  const play = (el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions = {}) =>
    running.push(el.animate(frames, { duration: DUR, easing: EASE, ...opts }));

  // --- nodes in the new drawing: glide or grow out of the ancestor ---------
  /** how far each node starts away from its place (for the edges below) */
  const start = new Map<string, { x: number; y: number }>();
  for (const g of now.svg.querySelectorAll<SVGGElement>(".jt-node")) {
    const id = g.dataset.id!;
    const p = now.pos.get(id)!;
    const was = old.pos.get(id);
    if (was) {
      const d = offset(screen(old, was), p);
      start.set(id, d);
      if (!still(d)) play(g, [{ transform: tr(d) }, { transform: "none" }]);
    } else {
      const anc = ancestor(id, now, old);
      const d = anc ? offset(screen(old, old.pos.get(anc)!), p) : { x: 0, y: 0 };
      start.set(id, d);
      g.style.transformOrigin = `${p.x}px ${p.y}px`; // scale around the node's centre, not the SVG's corner
      play(g, [{ transform: tr(d, 0.3), opacity: 0 }, { transform: "none", opacity: 1 }]);
    }
  }

  // --- edges and their tags: along with the nodes, or fade in ------------
  for (const el of now.svg.querySelectorAll<SVGElement>(".jt-edges .jt-edge, .jt-tags .jt-tag")) {
    const id = el.dataset.to!;
    const parent = now.pos.get(id)?.parent;
    const dc = start.get(id);
    const dp = parent ? start.get(parent) : undefined;
    const sameShift = old.pos.has(id) && parent && old.pos.has(parent) && dc && dp &&
      Math.abs(dc.x - dp.x) < 0.5 && Math.abs(dc.y - dp.y) < 0.5;
    if (sameShift) {
      if (!still(dc!)) play(el, [{ transform: tr(dc!) }, { transform: "none" }]);
    } else {
      // appears while the nodes arrive (backwards: hidden during the delay)
      play(el, [{ opacity: 0 }, { opacity: 1 }], { delay: DUR * 0.45, duration: DUR * 0.55, easing: "ease-in", fill: "backwards" });
    }
  }

  // --- what's gone: ghosts run back into the ancestor that stays ----------
  const gone = [...old.pos.keys()].filter((id) => !now.pos.has(id));
  if (!gone.length) return;
  const layer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  layer.setAttribute("class", "jt-ghosts");
  layer.setAttribute("aria-hidden", "true");
  now.svg.querySelector(".jt-nodes")?.before(layer); // under the real nodes
  ghosts = layer;
  const fading: Animation[] = [];
  for (const id of gone) {
    const sel = CSS.escape(id);
    const g = old.svg.querySelector<SVGGElement>(`.jt-node[data-id="${sel}"]`);
    if (!g) continue;
    const u = old.pos.get(id)!;
    const d0 = offset(screen(old, u), u); // where it was on screen
    const anc = ancestor(id, old, now);
    const d1 = anc ? offset(screen(now, now.pos.get(anc)!), u) : d0;
    // not a button any more: no focus, no name, not found by render.ts's nodeEl()
    g.setAttribute("class", g.getAttribute("class")!.replace(/\bjt-node\b/, "jt-ghost"));
    for (const a of ["tabindex", "role", "aria-label", "aria-expanded", "aria-describedby", "data-id"]) g.removeAttribute(a);
    g.style.transformOrigin = `${u.x}px ${u.y}px`;
    layer.append(g);
    fading.push(g.animate([{ transform: tr(d0) }, { transform: tr(d1, 0.3), opacity: 0 }], { duration: DUR, easing: EASE, fill: "forwards" }));
    // its edge and tag fade out quickly where they were
    for (const e of old.svg.querySelectorAll<SVGElement>(`.jt-edges [data-to="${sel}"], .jt-tags [data-to="${sel}"]`)) {
      layer.prepend(e);
      fading.push(e.animate([{ transform: tr(d0) }, { transform: tr(d0), opacity: 0 }], { duration: DUR * 0.5, fill: "forwards" }));
    }
  }
  running.push(...fading);
  // only now out of the DOM (fill forwards above: no flash of the ghost before
  // it's removed; removing it drops those animations too)
  Promise.all(fading.map((a) => a.finished)).then(
    () => {
      layer.remove();
      if (ghosts === layer) ghosts = null;
    },
    () => {}, // cancelled by the next switch, which removed the layer already
  );
}
