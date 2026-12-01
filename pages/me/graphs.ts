// The graphs of the X-ray layer (konzept-projekte.md 7c): each one turns a
// JSON from data/graphs/ (extracted from the code, step 3) into a GraphSpec
// for the generic renderer (graph.ts). This module, the renderer and every
// JSON are lazy chunks: projects.ts imports this file only once the X-ray is
// switched on or a graph panel comes near, and each JSON loads only for its
// own graph.
//
// To add a graph: one entry in GRAPHS (name = the host's data-graph in
// index.html), its texts in i18n/de.ts + en.ts (graph.*).
import { mountGraph, i18n, type GraphMark, type GraphSpec } from "./graph";

// --- Baukasten: modules (nodes), module imports (edges), routes (details) ---

type BaukastenJson = {
  meta: { routeCount: number; underLoadCount: number };
  nodes: { id: string; label: string; count: number; routes: { method: string; path: string; underLoad: boolean }[] }[];
  edges: { from: string; to: string }[];
};

// tested by the load generator: in the accent colour (konzept 7c)
const UNDER_LOAD: GraphMark = { symbol: "●", key: "graph.underLoad", hot: true };

function baukasten(data: BaukastenJson): GraphSpec {
  const { routeCount, underLoadCount } = data.meta;
  return {
    id: "baukasten",
    labelKey: "graph.baukasten",
    countKey: "graph.routes",
    edgeKey: "graph.imports",
    nodes: data.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      count: n.count,
      items: n.routes.map((r) => ({ text: `${r.method} ${r.path}`, mark: r.underLoad ? UNDER_LOAD : undefined })),
    })),
    edges: data.edges.map((e) => ({ from: e.from, to: e.to })),
    maxPerRow: 5,
    legend: [
      // "tested under load (100 of 198)", the numbers from the JSON's meta
      { mark: UNDER_LOAD, html: `${i18n("graph.underLoad")} (${underLoadCount} ${i18n("num.of")} ${routeCount})` },
      { html: i18n("graph.baukasten.legend") },
    ],
  };
}

// --- DB: table groups (nodes), foreign keys between groups (edges), tables + indexes (details) ---

type DbJson = {
  nodes: { id: string; label: string; count: number; tables: { name: string; indexes: { name: string; columns: string[]; unique: boolean }[] }[] }[];
  // `unindexed` is in the data but not shown: the page shows the done fix only (Kevin)
  edges: { from: string; to: string; count: number }[];
};

const UNIQUE: GraphMark = { symbol: "◆", key: "graph.unique" };
const INDEX: GraphMark = { symbol: "◇", key: "graph.index" };

function db(data: DbJson): GraphSpec {
  return {
    id: "db",
    labelKey: "graph.db",
    countKey: "graph.tables",
    edgeKey: "graph.fks",
    nodes: data.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      count: n.count,
      items: n.tables.map((t) => ({
        text: t.name,
        items: t.indexes.map((ix) => ({ text: ix.name, sub: `(${ix.columns.join(", ")})`, mark: ix.unique ? UNIQUE : INDEX })),
      })),
    })),
    edges: data.edges.map((e) => ({ from: e.from, to: e.to, weight: e.count })),
    maxPerRow: 3, // the DB sits in the narrower medium panel (~400 px at 1440)
    legend: [
      { mark: UNIQUE, html: i18n("graph.unique") },
      { mark: INDEX, html: i18n("graph.index") },
      { html: i18n("graph.db.legend") },
    ],
  };
}

// --- Tschobbo: modules (nodes, badge = files), runtime imports (edges), routes of the UI server (details) ---
// The repo is private: only module names, edges and route paths are shown
// (Kevin's OK). No file lists, no code, no link; the JSON's meta (with the
// remote) never reaches the page: GRAPHS takes only nodes + edges out of it.

type TschobboJson = {
  nodes: { id: string; label: string; files: number; routes: { method: string; path: string }[] }[];
  edges: { from: string; to: string }[];
};

// Rule (filter, the data stay as they are): core, config and storage are the
// base layer. Every other module imports at least one of them (checked
// against the JSON: 10 of 10), so their lines would only be noise (27 of 61).
// They stay as nodes, without any line, at the bottom (the renderer puts
// unconnected nodes last), and the legend names them as the base layer.
const TSCHOBBO_BASE = ["core", "config", "storage"];

function tschobbo(data: TschobboJson): GraphSpec {
  const base = new Set(TSCHOBBO_BASE);
  const routeCount = data.nodes.reduce((sum, n) => sum + n.routes.length, 0);
  const baseLabels = data.nodes.filter((n) => base.has(n.id)).map((n) => n.label);
  return {
    id: "tschobbo",
    labelKey: "graph.tschobbo",
    countKey: "graph.files",
    edgeKey: "graph.imports",
    nodes: data.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      count: n.files,
      // only the UI server has routes; the routes stay one flat list in the
      // JSON's order (sorted by path, so /api/jobs/… sit together already):
      // grouping by domain would add ~19 heading lines to the 70, since
      // nested items are always open
      items: n.routes.length ? n.routes.map((r) => ({ text: `${r.method} ${r.path}` })) : undefined,
    })),
    edges: data.edges.filter((e) => !base.has(e.from) && !base.has(e.to)).map((e) => ({ from: e.from, to: e.to })),
    maxPerRow: 5,
    legend: [
      { html: `${i18n("graph.base")}: ${baseLabels.join(", ")} · ${i18n("graph.tschobbo.base")}` },
      // "open the UI server: 70 routes", the number from the JSON
      { html: `${i18n("graph.tschobbo.legend")} (${routeCount} ${i18n("graph.routes")})` },
    ],
  };
}

// --- kev.dev: the modules of /me (nodes), their imports (edges), the pages of the build (one node) ---

type KevdevJson = {
  pages: { url: string; folder: string; lab: boolean }[];
  nodes: { id: string; label: string; external: boolean }[];
  edges: { from: string; to: string; lazy: boolean }[];
};

const EXTERNAL: GraphMark = { symbol: "↗", key: "graph.external" };
// virtual:git-log comes from a Vite plugin (vite.config.ts), not from npm
const VIRTUAL: GraphMark = { symbol: "◇", key: "graph.virtual" };
const LAB: GraphMark = { symbol: "○", key: "graph.lab" };

// Rule (derived, the data stay as they are): the 15 pages become one node
// "PAGES" (the table in vite.config.ts that makes them), its details the
// URLs, labs marked. It gets one line: to the index.html of each page whose
// folder holds a node of this graph, i.e. PAGES → /me's index.
const PAGES_ID = "PAGES";

function kevdev(data: KevdevJson): GraphSpec {
  const ids = new Set(data.nodes.map((n) => n.id));
  const pageEdges = data.pages.filter((p) => ids.has(`${p.folder}/index.html`)).map((p) => ({ from: PAGES_ID, to: `${p.folder}/index.html` }));
  return {
    id: "kevdev",
    labelKey: "graph.kevdev",
    countKey: "graph.pages",
    edgeKey: "graph.imports",
    nodes: [
      {
        id: PAGES_ID,
        label: PAGES_ID,
        count: data.pages.length,
        items: data.pages.map((p) => ({ text: p.url, mark: p.lab ? LAB : undefined })),
      },
      ...data.nodes.map((n) => ({
        id: n.id,
        label: n.label,
        mark: !n.external ? undefined : n.id.startsWith("virtual:") ? VIRTUAL : EXTERNAL,
      })),
    ],
    // every import of /me is static in the data (lazy: false), so no second line style
    edges: [...pageEdges, ...data.edges.map((e) => ({ from: e.from, to: e.to }))],
    maxPerRow: 7, // 13 modules at the bottom: 7 + 6 rows, nothing alone in a row
    legend: [
      { mark: EXTERNAL, html: i18n("graph.external") },
      { mark: VIRTUAL, html: i18n("graph.virtual") },
      { mark: LAB, html: i18n("graph.lab") },
      { html: i18n("graph.kevdev.legend") },
    ],
  };
}

/** name (data-graph) → loads its JSON and builds the spec */
const GRAPHS: Record<string, () => Promise<GraphSpec>> = {
  baukasten: async () => baukasten((await import("../../data/graphs/baukasten.json")).default as BaukastenJson),
  db: async () => db((await import("../../data/graphs/db.json")).default as DbJson),
  // destructured: the bundler keeps only these keys of the JSON (not its meta)
  tschobbo: async () => {
    const { nodes, edges } = await import("../../data/graphs/tschobbo.json");
    return tschobbo({ nodes, edges } as TschobboJson);
  },
  kevdev: async () => {
    const { pages, nodes, edges } = await import("../../data/graphs/kevdev.json");
    return kevdev({ pages, nodes, edges } as KevdevJson);
  },
};

/** Fills a host <div data-graph="…">; once (a second call does nothing). */
export async function loadGraph(host: HTMLElement) {
  if (host.dataset.graphState) return;
  const build = GRAPHS[host.dataset.graph!];
  if (!build) return;
  host.dataset.graphState = "loading";
  mountGraph(host, await build());
  host.dataset.graphState = "done";
}
