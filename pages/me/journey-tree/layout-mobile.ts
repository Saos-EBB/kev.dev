// Journey tree, mobile layout (< 700 px, concept #15): like `git log --graph`.
// One node per row, top to bottom; every branch runs in its own lane (12 px)
// on the left, the label sits to the right of the lanes; a branch leaves its
// parent's lane in a visible curve. Same TreeNode as the desktop layout
// (data.ts, buildTree), only placed differently.
//
// Order: depth first, parent before its children, siblings in data order
// (that is the order along a branch in history.json).
//
// Lanes, the one rule: a node's LAST child continues in the node's own lane
// (straight down, like a first-parent line in git); every other child branches
// off into the first free lane. A lane is free again as soon as the subtree in
// it has ended, so the next branch reuses it. Why "last" and not "first":
// a child is drawn only after all earlier siblings' subtrees, so the edge to a
// later child has to wait somewhere. Letting it wait in the parent's own lane
// (one line for all waiting siblings) costs no extra lane; if the first child
// continued the lane instead, every waiting sibling would need a lane of its
// own (level 2: ~14 lanes instead of 7). Lanes needed = the most "not last"
// branchings stacked on one path, plus one.
//
// The label starts right of the rightmost lane in use in its own row (and the
// gap below it), as in git log; so rows with few lanes get more room. Labels
// wrap (title by words, then date, branch tag and badge flowing after it),
// nothing is cut off. Text widths are estimated like on desktop (JetBrains
// Mono, 0.6 em per glyph); the width comes from the container.
import { badgeOf, branchLabel, dateLabel, isMissingDate, titleOf, type Lang, type NodeTyp, type TreeNode } from "./data";
import type { Layout, Placed, Run } from "./layout-desktop";

// geometry, in SVG units (= px: the SVG is drawn at the container's width)
const LANE = 12; // one lane (concept #15: ~12 px per branch)
const SIDE = 6; // left of lane 0
const TOP = 16;
const BOTTOM = 12;
const LABEL_GAP = 10; // rightmost lane → label
const RIGHT = 4; // room after the longest label line
const BEND = 16; // how high the curve into a branched-off child is
const MIN_ROW = 30; // node to node, at least
const ROW_AIR = 12; // below a label, before the next row
const GAP = 6; // between date, tag and badge on a line

// type sizes, the same as in journey-tree.css (.jt-title, .jt-date, .jt-tag)
const FS_TITLE = 12;
const FS_DATE = 10.5;
const FS_TAG = 9.5;
const LH_TITLE = 15;
const LH_META = 17; // a bit more: tag and badge boxes are 14 high
const CH = 0.6; // JetBrains Mono: advance width per em
const textW = (s: string, fs: number) => [...s].length * fs * CH;
const PAD = 5; // inside badge and tag boxes, left and right

/** The node shapes, smaller than on desktop: a milestone may reach a bit into the next lane, the rest stays in its own. */
export const RADIUS_M: Record<NodeTyp, number> = {
  meilenstein: 8, phase: 6, projekt: 4.5, ast: 4.5, version: 3.5, commit: 2.5,
};

const MISSING = "Datum fehlt"; // dev only (render.ts drops it live), as on desktop

/** x of a lane's centre line */
const laneX = (lane: number) => SIDE + LANE / 2 + lane * LANE;

/** Break `text` into lines of at most `max` characters: at spaces; a word longer than a line is split hard. */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (let word of text.split(" ")) {
    while ([...word].length > max) {
      // a word longer than the line: first finish the current line, then split
      if (line) (lines.push(line), (line = ""));
      lines.push([...word].slice(0, max).join(""));
      word = [...word].slice(max).join("");
    }
    if (!word) continue;
    if (!line) line = word;
    else if ([...line].length + 1 + [...word].length <= max) line += " " + word;
    else (lines.push(line), (line = word));
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * A label in the label's own frame (x right, y = baseline of the first line):
 * the title in as many lines as it needs, below it date, branch tag and badge,
 * flowing (a new line when one doesn't fit). `height`: from the first baseline
 * to the last.
 */
function labelOf(t: TreeNode, tag: string | null, lang: Lang, avail: number): { runs: Run[]; height: number } {
  const n = t.node;
  const runs: Run[] = [];
  const titleLines = wrap(titleOf(n, lang), Math.max(4, Math.floor(avail / (FS_TITLE * CH))));
  titleLines.forEach((s, i) => runs.push({ kind: "title", text: s, x: 0, y: 4 + i * LH_TITLE, w: textW(s, FS_TITLE) }));

  // the meta line(s): [tag] date [badge]; a span "ca. Okt 2025 – Jan 2026"
  // may break after the dash, like on desktop
  const date = dateLabel(n, lang);
  const missing = !date && isMissingDate(n) ? MISSING : null;
  const badge = badgeOf(n, lang);
  const pieces: Omit<Run, "x" | "y">[] = [];
  if (tag) pieces.push({ kind: "tag", text: tag, w: textW(tag, FS_TAG) + 2 * PAD });
  const d = date ?? missing;
  if (d) {
    const kind = date ? "date" : "missing";
    for (const part of d.split(/(?<= –) /))
      for (const s of wrap(part, Math.max(4, Math.floor(avail / (FS_DATE * CH)))))
        pieces.push({ kind, text: s, w: textW(s, FS_DATE) });
  }
  if (badge) pieces.push({ kind: "badge", text: badge, w: textW(badge, FS_DATE) + 2 * PAD });

  let x = 0;
  let y = 4 + (titleLines.length - 1) * LH_TITLE; // the title's last baseline
  pieces.forEach((q, i) => {
    if (i === 0 || x + q.w > avail) ((x = 0), (y += i === 0 ? LH_META - 1 : LH_META));
    runs.push({ ...q, x, y });
    x += q.w + GAP;
  });
  return { runs, height: y - 4 };
}

export function layoutMobile(root: TreeNode, lang: Lang, width: number): Layout {
  // pass 1: the order (depth first) and a lane per node
  type Item = { t: TreeNode; parent: Item | null; lane: number; tag: string | null; maxLane: number };
  const items: Item[] = [];
  const busy: boolean[] = [true]; // lane 0: the root's
  const take = () => {
    let i = busy.indexOf(false);
    if (i < 0) i = busy.length;
    busy[i] = true;
    return i;
  };
  const top = () => busy.lastIndexOf(true);
  const visit = (t: TreeNode, parent: Item | null, lane: number) => {
    // the lanes in use as this node's row starts (incl. its own and the curve into it):
    // the row before needs its label right of all of them
    if (items.length) items[items.length - 1].maxLane = Math.max(items[items.length - 1].maxLane, top());
    const item: Item = {
      t, parent, lane,
      tag: parent ? branchLabel(t.node, parent.t.node, parent.t === root) : null,
      maxLane: Math.max(lane, top()),
    };
    items.push(item);
    const kids = t.children;
    if (!kids.length) busy[lane] = false; // the branch ends here, its lane is free
    kids.forEach((c, i) => visit(c, item, i === kids.length - 1 ? lane : take()));
  };
  visit(root, null, 0);

  // pass 2: rows top to bottom; each row as high as its label needs
  const nodes: Placed[] = [];
  const placed = new Map<Item, Placed>();
  let y = TOP;
  for (const it of items) {
    const labelX = SIDE + (it.maxLane + 1) * LANE + LABEL_GAP;
    const { runs, height } = labelOf(it.t, it.tag, lang, width - labelX - RIGHT);
    const p: Placed = {
      t: it.t,
      x: laneX(it.lane),
      y,
      r: RADIUS_M[it.t.node.typ],
      parent: it.parent ? placed.get(it.parent)! : null,
      busY: 0, // desktop only
      tag: null, // on mobile the branch tag sits in the label
      label: { x: labelX, y, turned: false, runs },
    };
    placed.set(it, p);
    nodes.push(p);
    y += Math.max(MIN_ROW, height + ROW_AIR + 10); // 10: the title's cap height above the node centre
  }
  const last = nodes[nodes.length - 1];
  const bottom = last.y + Math.max(last.r, Math.max(...last.label.runs.map((q) => q.y)) + 4);
  return { nodes, width, height: bottom + BOTTOM };
}

/**
 * The edge into `p`: down its parent's lane; into a branched-off child (other
 * lane) with an S-curve just above the child, git-log style. One path per
 * child (step 6 can draw each with stroke-dashoffset); edges to later siblings
 * share the parent's lane.
 */
export function edgePathMobile(p: Placed): string {
  const q = p.parent!;
  const y0 = q.y + q.r;
  const y2 = p.y - p.r;
  if (p.x === q.x) return `M${q.x} ${y0}V${y2}`;
  const y1 = Math.max(y0, y2 - BEND);
  const k = (y2 - y1) / 2;
  return `M${q.x} ${y0}V${y1}C${q.x} ${y1 + k} ${p.x} ${y2 - k} ${p.x} ${y2}`;
}
