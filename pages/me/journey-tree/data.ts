// Journey tree (#weg), the data side: what the tree shows, independent of
// how it's laid out. Used twice:
//   - by vite.config.ts ("journey-tree" plugin): sanitize() turns
//     data/journey/history.json into the virtual module "virtual:journey",
//     and listHtml() writes the no-JS list into index.html at build time;
//   - by the page (render.ts): buildTree() per level, then a layout function
//     (layout-desktop.ts ≥ 700 px, layout-mobile.ts below) on the same tree.
// So this file must run in Node too: no DOM, no import.meta.env, no i18n/index.ts
// (that one reads localStorage at import); only the plain dictionaries.
// Concept: docs/konzept-journey.md (sections 1–3).
import { de, type Key } from "../i18n/de";
import { en, enNodeTitles } from "../i18n/en";

export type Lang = "de" | "en";

/** Node types of history.json. "version" is drawn like a project, smaller; "ast" is a branch hub ("Für mich gebaut"). */
export type NodeTyp = "projekt" | "phase" | "meilenstein" | "version" | "ast" | "commit";

/** One node as the page gets it: only what may be shown (see sanitize()). */
export interface JNode {
  id: string;
  /** 1 = outline, 2 = all projects/milestones/versions, 3 = commits (only per node, step 4) */
  stufe: 1 | 2 | 3;
  typ: NodeTyp;
  titel: string;
  /** ISO ("2026-04-02", "2025-10"), a text ("ca. Okt 2025 – Jan 2026"), "fehlt" or null */
  datum: string | null;
  /** e.g. "vor Git" */
  badge: string | null;
  repo: string | null;
  /** java, js, sql, ts, llm, web, … (the branch labels) */
  track: string | null;
  parent: string | null;
  /** the panel in #projekte, for "Zum Projekt →" (step 4) */
  panelId: string | null;
  /** 1 sentence for the info card (step 4); null in the build while it's a [KEVIN: …] placeholder */
  satz: string | null;
  uploadDatum: string | null;
  /** commit hash, only for public repos */
  hash: string | null;
}

/** A repo as the page gets it. Private repos never carry a URL (concept #19). */
export interface JRepo {
  id: string;
  name: string;
  sichtbarkeit: "public" | "private";
  url: string | null;
  firstCommit: string | null;
  lastCommit: string | null;
  commitCount: number | null;
  activeDays: number | null;
}

export interface JourneyData {
  stand: string;
  repos: JRepo[];
  knoten: JNode[];
}

/** true for a "[KEVIN: …]" placeholder (live invisible, concept #22) */
export const isPlaceholder = (s: string | null | undefined) => !!s && s.includes("[KEVIN");

// --- sanitize: history.json → what goes into the bundle -------------------
// history.json also holds research notes (quelle, unsicher, parentGrund,
// notiz, …) that name private commits and files. Only the fields above go
// out; stufe-3 commits only once Kevin released them (freigegeben: true,
// concept #20); URLs and hashes only for public repos.

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);
const num = (v: unknown) => (typeof v === "number" ? v : null);

export function sanitize(raw: unknown, { keepPlaceholders }: { keepPlaceholders: boolean }): JourneyData {
  const h = raw as { stand: string; repos: Raw[]; knoten: Raw[] };
  const repos: JRepo[] = h.repos.map((r) => {
    const pub = r.sichtbarkeit === "public";
    return {
      id: String(r.id),
      name: String(r.name),
      sichtbarkeit: pub ? "public" : "private",
      url: pub ? str(r.url) : null,
      firstCommit: str(r.firstCommit),
      lastCommit: str(r.lastCommit),
      commitCount: num(r.commitCount),
      activeDays: num(r.activeDays),
    };
  });
  const isPublic = new Set(repos.filter((r) => r.sichtbarkeit === "public").map((r) => r.id));
  const knoten: JNode[] = h.knoten
    .filter((k) => k.stufe !== 3 || k.freigegeben === true)
    .map((k) => {
      const satz = str(k.satz);
      return {
        id: String(k.id),
        stufe: k.stufe as 1 | 2 | 3,
        typ: k.typ as NodeTyp,
        titel: String(k.titel),
        datum: str(k.datum),
        badge: str(k.badge),
        repo: str(k.repo),
        track: str(k.track),
        parent: str(k.parent),
        panelId: str(k.panelId),
        satz: isPlaceholder(satz) && !keepPlaceholders ? null : satz,
        uploadDatum: str(k.uploadDatum),
        hash: isPublic.has(String(k.repo)) ? str(k.hash) : null,
      };
    });
  return { stand: h.stand, repos, knoten };
}

// --- the tree ----------------------------------------------------------------

export interface TreeNode {
  node: JNode;
  children: TreeNode[];
  depth: number;
}

/** What is shown: the global level (the +/- switch) and, from step 4 on, the nodes whose commits are unfolded. */
export interface Visibility {
  level: 1 | 2;
  expanded?: ReadonlySet<string>;
}

/** A node shows at its level or below; a commit (stufe 3) only under an unfolded parent. */
export const isVisible = (n: JNode, vis: Visibility) =>
  n.stufe === 3 ? !!vis.expanded?.has(n.parent ?? "") : n.stufe <= vis.level;

/**
 * The tree from the parent links, children in data order (= the order along
 * the branch, history.json lists them that way). A hidden node hides its
 * whole subtree. The root is the node without a parent (bootcamp-start).
 */
export function buildTree(knoten: JNode[], vis: Visibility): TreeNode {
  const shown = knoten.filter((n) => isVisible(n, vis));
  const kids = new Map<string, JNode[]>();
  for (const n of shown) if (n.parent) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n]);
  const root = shown.find((n) => !n.parent);
  if (!root) throw new Error("journey: no root node");
  const grow = (node: JNode, depth: number): TreeNode => ({
    node,
    depth,
    children: (kids.get(node.id) ?? []).map((c) => grow(c, depth + 1)),
  });
  return grow(root, 0);
}

/** All nodes of a tree, parents before children. */
export function walk(t: TreeNode, out: TreeNode[] = []): TreeNode[] {
  out.push(t);
  for (const c of t.children) walk(c, out);
  return out;
}

// --- labels --------------------------------------------------------------------

/** A UI text in `lang` (empty EN falls back to DE, as in i18n/index.ts). */
export const tr = (lang: Lang, key: Key) => (lang === "en" && en[key]) || de[key];

/** The node's title: history.json's own (German) one; in EN its translation where the title is German. */
export const titleOf = (n: JNode, lang: Lang) => (lang === "en" && enNodeTitles[n.id]) || n.titel;

/** "fehlt": the date is missing in the data (shown only in dev, marked). */
export const isMissingDate = (n: JNode) => n.datum === "fehlt";

/**
 * The date label: "Okt 2025" for ISO dates (month is enough for a label, the
 * tree is no time axis), text dates as they are ("ca." stays: those are the
 * uncertain ones, concept #1), in EN with "ca." and the months translated.
 * null: no label ("fehlt" or none).
 */
export function dateLabel(n: JNode, lang: Lang): string | null {
  const d = n.datum;
  if (!d || isMissingDate(n)) return null;
  const months = tr(lang, "jtree.months").split(" ");
  const iso = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(d);
  if (iso) return `${months[Number(iso[2]) - 1]} ${iso[1]}`;
  if (lang === "de") return d;
  const deMonths = de["jtree.months"].split(" ");
  return d
    .replace(/\bca\./g, tr(lang, "jtree.ca"))
    .replace(/\p{L}+/gu, (w) => (deMonths.includes(w) ? months[deMonths.indexOf(w)] : w));
}

/** The badge ("vor Git") in `lang`. */
export const badgeOf = (n: JNode, lang: Lang) => (n.badge === "vor Git" ? tr(lang, "jtree.preGit") : n.badge);

// branch labels: tech names, the same in every language
const TRACKS: Record<string, string> = {
  java: "Java", js: "JS", sql: "SQL", ts: "TS", llm: "LLM", web: "Web",
  unity: "Unity", godot: "Godot", cpp: "C++", python: "Python", shell: "Shell",
};

/** A track's label ("ts" → "TS"), for the info card (card.ts). */
export const trackLabel = (track: string) => TRACKS[track] ?? track;

/**
 * A day-exact ISO date in full ("22. Jan. 2026" / "Jan 22, 2026"), for the
 * info card; anything else (a month, a text date) as the tree labels it.
 */
export function fullDate(d: string, lang: Lang): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return dateLabel({ datum: d } as JNode, lang) ?? d;
  return new Date(`${d}T12:00:00`).toLocaleDateString(lang === "de" ? "de-DE" : "en-US", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * The branch label on the edge into `child`, as in the sketch ("Java", "JS",
 * "SQL", "TS", "LLM"): where a branch starts, i.e. the child's track differs
 * from its parent's, and on the first edge from the root. Milestones and
 * nodes without a track carry none.
 */
export function branchLabel(child: JNode, parent: JNode, isRoot: boolean): string | null {
  if (!child.track || child.typ === "meilenstein") return null;
  if (!isRoot && child.track === parent.track) return null;
  return TRACKS[child.track] ?? child.track;
}

// --- the list (no JS; with JS: for screen readers, and the view under 700 px) --

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ESC[c]);

/** The <li>s of a nested list (the caller supplies the outer <ul class="jtree-list">), same data as the SVG. */
export function listHtml(t: TreeNode, lang: Lang): string {
  const li = (t: TreeNode): string => {
    const n = t.node;
    const date = dateLabel(n, lang);
    const badge = badgeOf(n, lang);
    const kids = t.children.length ? `<ul>${t.children.map(li).join("")}</ul>` : "";
    return (
      `<li class="jl jl--${n.typ}${n.badge ? " jl--pregit" : ""}">` +
      `<span class="jl-title">${esc(titleOf(n, lang))}</span>` +
      (date ? ` <span class="jl-date">${esc(date)}</span>` : "") +
      (badge ? ` <span class="jl-badge">${esc(badge)}</span>` : "") +
      kids +
      `</li>`
    );
  };
  return li(t);
}
