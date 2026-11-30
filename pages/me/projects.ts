// Section 4 "Projekte", every project a manga panel (sections.css): a system
// diagram (SVG nodes + paths, the connections light up while you scroll,
// stroke-dashoffset), with it what makes it special and what annoyed me
// (a speech bubble). The copy is in index.html (mine from
// projects-data.ts, cut to max. three sentences); here only the diagrams,
// which follow the pipelines described there. Each <div data-dg="…"> in the
// markup gets the diagram with the same key.
import "./sections.css";
import gsap from "gsap";
import { calm } from "./motion";
import { reveal } from "./reveal";
import { tHtml, isKey, type Key } from "./i18n";

// label/sub: a dictionary key (i18n/de.ts) or, for names and tech terms, the text itself
type Node = { id: string; label: string; sub?: string; x: number; y: number };
type Diagram = { nodes: Node[]; edges: [string, string][] };

const DIAGRAMS: Record<string, Diagram> = {
  // YourBrand, big panel: one set of modules, per tenant its own config, database and branding
  baukasten: {
    nodes: [
      { id: "modules", label: "dg.modules", x: 110, y: 60 },
      { id: "config", label: "Config", sub: "dg.perTenant", x: 290, y: 60 },
      { id: "db", label: "dg.ownDb", sub: "dg.perTenant", x: 290, y: 180 },
      { id: "brand", label: "Branding", x: 110, y: 180 },
    ],
    edges: [["modules", "config"], ["config", "db"], ["db", "brand"]],
  },
  // YourBrand, medium panel
  db: {
    nodes: [
      { id: "backend", label: "Backend", x: 60, y: 120 },
      { id: "pool", label: "Pool (20)", x: 200, y: 120 },
      { id: "pg", label: "PostgreSQL", sub: "+ PostGIS", x: 340, y: 120 },
    ],
    edges: [["backend", "pool"], ["pool", "pg"]],
  },
  tschobbo: {
    nodes: [
      { id: "boards", label: "dg.boards", x: 60, y: 60 },
      { id: "scrape", label: "Scraper", sub: "Playwright", x: 200, y: 60 },
      { id: "filter", label: "dg.filter", sub: "Regex · JEV", x: 340, y: 60 },
      { id: "letter", label: "dg.letter", sub: "llama.cpp · Gemma 4", x: 340, y: 180 },
      { id: "review", label: "dg.review", sub: "dg.reviewSub", x: 200, y: 180 },
      { id: "gmail", label: "dg.gmail", x: 60, y: 180 },
    ],
    edges: [["boards", "scrape"], ["scrape", "filter"], ["filter", "letter"], ["letter", "review"], ["review", "gmail"]],
  },
  // YourBrand, small panel: the load generator
  loadtest: {
    nodes: [
      { id: "target", label: "dg.target", sub: "target.sh", x: 60, y: 60 },
      { id: "engine", label: "Engine", sub: "C++17 · epoll", x: 200, y: 60 },
      { id: "nginx", label: "nginx", x: 340, y: 60 },
      { id: "api", label: "YourBrand", sub: "Backend", x: 340, y: 180 },
      { id: "check", label: "check", sub: "5xx · p95", x: 200, y: 180 },
    ],
    edges: [["target", "engine"], ["engine", "nginx"], ["nginx", "api"], ["api", "check"], ["check", "engine"]],
  },
  aniscript: {
    nodes: [
      { id: "site", label: "dg.site", sub: "dg.siteSub", x: 60, y: 120 },
      { id: "mgr", label: "ScriptCat", sub: "Manifest V3", x: 200, y: 120 },
      { id: "play", label: "Autoplay", x: 340, y: 40 },
      { id: "skip", label: "dg.skip", x: 340, y: 120 },
      { id: "prog", label: "dg.progress", x: 340, y: 200 },
    ],
    edges: [["site", "mgr"], ["mgr", "play"], ["mgr", "skip"], ["mgr", "prog"]],
  },
  oskalizer: {
    nodes: [
      { id: "keys", label: "dg.keys", sub: "dg.keysSub", x: 60, y: 120 },
      { id: "app", label: "Oskalizer", sub: "Python · pygame", x: 200, y: 120 },
      { id: "screen", label: "dg.screen", sub: "dg.screenSub", x: 340, y: 50 },
      { id: "tts", label: "Piper TTS", sub: "dg.ttsSub", x: 340, y: 190 },
    ],
    edges: [["keys", "app"], ["app", "screen"], ["app", "tts"]],
  },
};

const NODE_W = 118, NODE_H = 46;
const PAD = 16; // room above and below the nodes in the viewBox

// a node's text: translated (and marked for the switch) when it's a key
const text = (s: string) => (isKey(s) ? `<tspan data-i18n="${s}">${tHtml(s)}</tspan>` : s);

// `key`: the diagram's name in DIAGRAMS, also its dictionary key (dg.<key>) for the aria-label
function diagram(key: string, p: Diagram) {
  const at = Object.fromEntries(p.nodes.map((n) => [n.id, n]));
  const paths = p.edges.map(([a, b]) => {
    const A = at[a], B = at[b];
    // leave/enter at the box edges, an elbow when they're not in line
    const horizontal = Math.abs(A.y - B.y) < 1;
    const vertical = Math.abs(A.x - B.x) < 1;
    const sx = A.x + (horizontal ? Math.sign(B.x - A.x) * NODE_W / 2 : vertical ? 0 : NODE_W / 2);
    const sy = A.y + (vertical ? Math.sign(B.y - A.y) * NODE_H / 2 : 0);
    const ex = B.x - (horizontal ? Math.sign(B.x - A.x) * NODE_W / 2 : vertical ? 0 : NODE_W / 2);
    const ey = B.y - (vertical ? Math.sign(B.y - A.y) * NODE_H / 2 : 0);
    const d = horizontal || vertical ? `M${sx},${sy} L${ex},${ey}` : `M${sx},${sy} H${(sx + ex) / 2} V${ey} H${ex}`;
    return `<path class="dg-edge" d="${d}" pathLength="1"/>`;
  });
  const nodes = p.nodes.map(
    (n) => `<g class="dg-node" transform="translate(${n.x - NODE_W / 2},${n.y - NODE_H / 2})">
      <rect width="${NODE_W}" height="${NODE_H}"/>
      <text x="${NODE_W / 2}" y="${n.sub ? 19 : 28}" class="dg-label">${text(n.label)}</text>
      ${n.sub ? `<text x="${NODE_W / 2}" y="35" class="dg-sub">${text(n.sub)}</text>` : ""}
    </g>`,
  );
  // as tall as its nodes (a one-row diagram stays a strip), 400 wide like the grid
  const ys = p.nodes.map((n) => n.y);
  const top = Math.min(...ys) - NODE_H / 2 - PAD, height = Math.max(...ys) - Math.min(...ys) + NODE_H + 2 * PAD;
  return `<svg class="dg" viewBox="0 ${top} 400 ${height}" role="img" aria-label="${tHtml(`dg.${key}` as Key)}" data-i18n-attr="aria-label:dg.${key}">
    <defs><marker id="dg-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>
    ${paths.join("")}${nodes.join("")}
  </svg>`;
}

export function mountProjects(root: HTMLElement) {
  // every panel rises in once it is reached (the start state is in sections.css);
  // panels are tall, so 10 % on screen is enough
  reveal(root.querySelectorAll(".proj"), { threshold: 0.1 });
  // draw each diagram into its placeholder (replaces the noscript fallback)
  root.querySelectorAll<HTMLElement>(".proj-dg[data-dg]").forEach((el) => {
    el.innerHTML = diagram(el.dataset.dg!, DIAGRAMS[el.dataset.dg!]);
  });
  // connections light up one after another while the diagram scrolls through
  root.querySelectorAll<SVGSVGElement>(".projects .dg").forEach((svg) => {
    if (calm) return; // drawn complete, nothing moves
    const edges = svg.querySelectorAll(".dg-edge");
    const nodes = svg.querySelectorAll(".dg-node");
    const tl = gsap.timeline({ scrollTrigger: { trigger: svg, start: "top 75%", end: "bottom 45%", scrub: true } });
    tl.from(nodes, { opacity: 0.25, stagger: 0.1, duration: 0.2 }, 0);
    edges.forEach((e, i) => tl.fromTo(e, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: "none" }, 0.1 + i * 0.25));
  });
}
