// Journey tree, desktop layout (≥ 700 px): a structure tree, no time axis
// (concept #1). Depth = y (one row per generation, equal spacing), x from the
// width of each subtree; no library. Mobile gets its own layout function on
// the same TreeNode (layout-mobile.ts).
//
// x: every subtree knows, per row, how far it reaches left and right of its
// root (its "contour": nodes, labels, branch tags). Siblings are set side by
// side as close as every shared row allows; the parent sits centred over its
// first and last child, its label to the right of it in its own row. A row
// only holds one generation, so this is all the collision check needed
// (a simple Reingold–Tilford). Without contours, a label would reserve its
// width in every row below it too, and level 2 got twice as wide.
//
// Leaves: label to the right as well, as long as the whole tree fits MAX_W.
// If not (level 2, ~33 leaves), every leaf gets a narrow column and its label
// hangs down under it in one line, turned 90° (like tategaki); its contour
// then covers the rows it hangs through.
//
// Text widths are estimated, not measured: the labels use JetBrains Mono, a
// monospace font with 0.6 em per glyph, so the estimate holds (and the layout
// works in Node and before the font has loaded).
import { badgeOf, branchLabel, dateLabel, isMissingDate, titleOf, type Lang, type NodeTyp, type TreeNode } from "./data";

// geometry, in SVG units (≈ px at 1:1)
const ROW = 84; // one generation
const BUS = 38; // the horizontal edge part, below the parent (under its up to 3 label lines)
const TOP = 40; // room above the root
const SIDE = 24; // room left and right
const BOTTOM = 32;
const GAP = 8; // node → label, and between label parts
const AIR = 12; // after a label, before whatever comes next in the row
const HANG = 22; // the column of a leaf with a hanging label (one text line + its halo)
const MAX_W = 1240; // wider than this: hanging leaf labels
const COMMIT_MAX = 40; // a commit subject longer than this is cut in the label (step 4)

// type sizes, the same as in journey-tree.css (.jt-title, .jt-date, .jt-tag)
const FS_TITLE = 12;
const FS_DATE = 10.5;
const FS_TAG = 9.5;
const CH = 0.6; // JetBrains Mono: advance width per em
const textW = (s: string, fs: number) => [...s].length * fs * CH;
const PAD = 5; // inside badge and tag boxes, left and right

/** Radius of each node shape (roughly half its width). */
export const RADIUS: Record<NodeTyp, number> = {
  meilenstein: 14, phase: 12, projekt: 9, ast: 9, version: 7, commit: 4,
};

/**
 * One piece of a label, positioned in the label's own frame (x to the right,
 * y = baseline). "missing": a date that says "fehlt" (drawn only in dev);
 * badge and tag are text in a box of width `w`.
 */
export interface Run {
  kind: "title" | "date" | "missing" | "badge" | "tag";
  text: string;
  x: number;
  y: number;
  w: number;
}

export interface Placed {
  t: TreeNode;
  x: number;
  y: number;
  r: number;
  /** where the label frame starts and whether it's turned 90° (hanging under a leaf) */
  label: { x: number; y: number; turned: boolean; runs: Run[] };
  /** the branch label on the drop into this node (centre), unless it's part of a hanging label */
  tag: { text: string; x: number; y: number; w: number } | null;
  /** y of the bus the edge into this node runs along (between parent and child) */
  busY: number;
  parent: Placed | null;
}

export interface Layout {
  nodes: Placed[];
  width: number;
  height: number;
}

const MISSING = "Datum fehlt"; // dev only (render.ts drops it live), so German only

/** The pieces of a label and how far it reaches (its width; turned: its length). */
function runsOf(t: TreeNode, lang: Lang, hanging: boolean, tag: string | null): { runs: Run[]; size: number } {
  const n = t.node;
  // a commit's subject can be long; in the tree it's cut (the card has it whole)
  const full = titleOf(n, lang);
  const title = n.typ === "commit" && [...full].length > COMMIT_MAX ? [...full].slice(0, COMMIT_MAX - 1).join("").trimEnd() + "…" : full;
  const date = dateLabel(n, lang);
  const missing = !date && isMissingDate(n) ? MISSING : null;
  const d = date ?? missing;
  const dKind = date ? "date" : "missing";
  const badge = badgeOf(n, lang);
  const runs: Run[] = [];
  const box = (kind: "badge" | "tag", text: string, fs: number, x: number, y: number) => {
    const w = textW(text, fs) + 2 * PAD;
    runs.push({ kind, text, x, y, w });
    return w;
  };

  if (hanging) {
    // one line: [tag] title  date [badge]
    let x = 0;
    if (tag) x += box("tag", tag, FS_TAG, x, 4) + GAP;
    runs.push({ kind: "title", text: title, x, y: 4, w: textW(title, FS_TITLE) });
    x += textW(title, FS_TITLE) + GAP;
    if (d) {
      runs.push({ kind: dKind, text: d, x, y: 4, w: textW(d, FS_DATE) });
      x += textW(d, FS_DATE) + GAP;
    }
    if (badge) x += box("badge", badge, FS_DATE, x, 4) + GAP;
    return { runs, size: x - GAP };
  }

  // beside the node: the title (the badge right after it), then the date in
  // up to two lines (a span "ca. Okt 2025 – Jan 2026" breaks after the dash)
  runs.push({ kind: "title", text: title, x: 0, y: 4, w: textW(title, FS_TITLE) });
  let size = textW(title, FS_TITLE);
  if (badge) size += GAP + box("badge", badge, FS_DATE, size + GAP, 4);
  const lines = d ? d.split(/(?<= –) /) : [];
  lines.forEach((line, i) => {
    runs.push({ kind: dKind, text: line, x: 0, y: 17 + 12 * i, w: textW(line, FS_DATE) });
    size = Math.max(size, textW(line, FS_DATE));
  });
  return { runs, size };
}

export function layoutDesktop(root: TreeNode, lang: Lang): Layout {
  const r = (t: TreeNode) => RADIUS[t.node.typ];
  const parentOf = new Map<TreeNode, TreeNode>();
  const link = (t: TreeNode) => t.children.forEach((c) => (parentOf.set(c, t), link(c)));
  link(root);
  const tagOf = (t: TreeNode) => {
    const p = parentOf.get(t);
    return p ? branchLabel(t.node, p.node, p === root) : null;
  };

  // pass 1: per subtree its contour (row → [left, right] around its root's x)
  // and the x of every node in it, relative to that root
  type Contour = Map<number, [number, number]>;
  type Sub = { contour: Contour; xs: Map<TreeNode, number> };
  const add = (c: Contour, row: number, l: number, rr: number) => {
    const e = c.get(row);
    c.set(row, e ? [Math.min(e[0], l), Math.max(e[1], rr)] : [l, rr]);
  };
  const measure = (hanging: boolean, rootLeft: boolean) => {
    const visit = (t: TreeNode): Sub => {
      const contour: Contour = new Map();
      const xs = new Map<TreeNode, number>();
      if (t.children.length) {
        // children left to right, each as far left as every shared row allows
        const subs = t.children.map(visit);
        const offs: number[] = [];
        subs.forEach((sub, i) => {
          let off = i ? offs[i - 1] : 0;
          if (i) for (const [row, [l]] of sub.contour) {
            const e = contour.get(row);
            if (e) off = Math.max(off, e[1] - l);
          }
          offs.push(off);
          for (const [row, [l, rr]] of sub.contour) add(contour, row, l + off, rr + off);
        });
        // the parent centred over its first and last child: shift all to its x
        const mid = (offs[0] + offs[offs.length - 1]) / 2;
        for (const [row, [l, rr]] of contour) contour.set(row, [l - mid, rr - mid]);
        subs.forEach((sub, i) => sub.xs.forEach((x, n) => xs.set(n, x + offs[i] - mid)));
      }
      xs.set(t, 0);
      // the node itself: its shape, its label, the tag on the drop into it
      const hang = hanging && !t.children.length;
      const tag = tagOf(t);
      const own = runsOf(t, lang, hang, hang ? tag : null).size;
      if (hang) {
        const end = r(t) + GAP + own; // below the node's centre
        const last = t.depth + Math.max(0, Math.floor((end - BUS) / ROW) + 1);
        for (let row = t.depth; row <= last; row++) add(contour, row, -HANG / 2, HANG / 2);
      } else if (t === root && rootLeft) {
        // the root is alone in its row: its (long) label may go to the left,
        // over the tree, where that keeps the tree narrower (see below)
        add(contour, t.depth, -(r(t) + GAP + own + AIR), r(t) + 4);
      } else {
        add(contour, t.depth, -r(t) - 4, r(t) + GAP + own + AIR);
        if (tag) {
          const half = (textW(tag, FS_TAG) + 2 * PAD) / 2 + 4;
          add(contour, t.depth, -half, half);
        }
      }
      return { contour, xs };
    };
    const sub = visit(root);
    const left = Math.min(...[...sub.contour.values()].map((e) => e[0]));
    const right = Math.max(...[...sub.contour.values()].map((e) => e[1]));
    return { xs: sub.xs, rootX: SIDE - left, width: right - left + 2 * SIDE, rootLeft };
  };

  // the narrower of root label right / left
  const best = (hanging: boolean) => {
    const a = measure(hanging, false);
    const b = measure(hanging, true);
    return b.width < a.width ? b : a;
  };
  let hanging = false;
  let m = best(false);
  if (m.width > MAX_W) {
    hanging = true;
    m = best(true);
  }

  // pass 2: absolute positions, labels and tags
  const nodes: Placed[] = [];
  const place = (t: TreeNode, parent: Placed | null) => {
    const x = m.rootX + m.xs.get(t)!;
    const y = TOP + t.depth * ROW;
    const hang = hanging && !t.children.length;
    const tagText = tagOf(t);
    const { runs, size: own } = runsOf(t, lang, hang, hang ? tagText : null);
    const busY = parent ? parent.y + BUS : y;
    const labelX = t === root && m.rootLeft ? x - r(t) - GAP - own : x + r(t) + GAP;
    const p: Placed = {
      t, x, y, r: r(t), parent, busY,
      tag: tagText && !hang ? { text: tagText, x, y: (busY + y - r(t)) / 2, w: textW(tagText, FS_TAG) + 2 * PAD } : null,
      label: hang ? { x, y: y + r(t) + GAP, turned: true, runs } : { x: labelX, y, turned: false, runs },
    };
    nodes.push(p);
    for (const c of t.children) place(c, p);
  };
  place(root, null);

  // the lowest point: the end of a hanging label, or a label's last line
  const bottom = Math.max(
    ...nodes.map(({ label: l }) =>
      l.turned ? l.y + Math.max(...l.runs.map((q) => q.x + q.w)) : l.y + Math.max(...l.runs.map((q) => q.y)) + 4,
    ),
  );
  return { nodes, width: m.width, height: bottom + BOTTOM };
}
