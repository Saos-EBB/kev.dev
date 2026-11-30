// Section 4 "Projekte": per project a system diagram (SVG nodes + paths, the
// connections light up while you scroll, stroke-dashoffset), next to it what
// makes it special and what annoyed me. The copy is in index.html (mine from
// projects-data.ts, cut to max. three sentences); here only the diagrams,
// which follow the pipelines described there. Each <div data-dg="…"> in the
// markup gets the diagram with the same key.
import "./sections.css";
import gsap from "gsap";
import { calm } from "./motion";

type Node = { id: string; label: string; sub?: string; x: number; y: number };
type Diagram = { title: string; nodes: Node[]; edges: [string, string][] };

const DIAGRAMS: Record<string, Diagram> = {
  tschobbo: {
    title: "TschoBBo",
    nodes: [
      { id: "boards", label: "Jobbörsen", x: 60, y: 60 },
      { id: "scrape", label: "Scraper", sub: "Playwright", x: 200, y: 60 },
      { id: "filter", label: "Filter", sub: "Regex · JEV", x: 340, y: 60 },
      { id: "letter", label: "Anschreiben", sub: "llama.cpp · Gemma 4", x: 340, y: 180 },
      { id: "review", label: "Review", sub: "ich", x: 200, y: 180 },
      { id: "gmail", label: "Gmail-Entwurf", x: 60, y: 180 },
    ],
    edges: [["boards", "scrape"], ["scrape", "filter"], ["filter", "letter"], ["letter", "review"], ["review", "gmail"]],
  },
  loadtest: {
    title: "Loadtest",
    nodes: [
      { id: "target", label: "Ziel", sub: "target.sh", x: 60, y: 60 },
      { id: "engine", label: "Engine", sub: "C++17 · epoll", x: 200, y: 60 },
      { id: "nginx", label: "nginx", x: 340, y: 60 },
      { id: "api", label: "YourBrand", sub: "Backend", x: 340, y: 180 },
      { id: "check", label: "check", sub: "5xx · p95", x: 200, y: 180 },
    ],
    edges: [["target", "engine"], ["engine", "nginx"], ["nginx", "api"], ["api", "check"], ["check", "engine"]],
  },
  aniscript: {
    title: "AniScript",
    nodes: [
      { id: "site", label: "Streaming-Seite", sub: "Player im iframe", x: 60, y: 120 },
      { id: "mgr", label: "ScriptCat", sub: "Manifest V3", x: 200, y: 120 },
      { id: "play", label: "Autoplay", x: 340, y: 40 },
      { id: "skip", label: "Intro-Skip", x: 340, y: 120 },
      { id: "prog", label: "Fortschritt", x: 340, y: 200 },
    ],
    edges: [["site", "mgr"], ["mgr", "play"], ["mgr", "skip"], ["mgr", "prog"]],
  },
  oskalizer: {
    title: "Oskalizer",
    nodes: [
      { id: "keys", label: "Tastatur + Maus", sub: "evdev, exklusiv", x: 60, y: 120 },
      { id: "app", label: "Oskalizer", sub: "Python · pygame", x: 200, y: 120 },
      { id: "screen", label: "Vollbild", sub: "Buchstabe + Tier", x: 340, y: 50 },
      { id: "tts", label: "Piper TTS", sub: "Thread pro Taste", x: 340, y: 190 },
    ],
    edges: [["keys", "app"], ["app", "screen"], ["app", "tts"]],
  },
};

const NODE_W = 118, NODE_H = 46;

function diagram(p: Diagram) {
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
      <text x="${NODE_W / 2}" y="${n.sub ? 19 : 28}" class="dg-label">${n.label}</text>
      ${n.sub ? `<text x="${NODE_W / 2}" y="35" class="dg-sub">${n.sub}</text>` : ""}
    </g>`,
  );
  return `<svg class="dg" viewBox="0 0 400 240" role="img" aria-label="Systemdiagramm ${p.title}: ${p.nodes.map((n) => n.label).join(", ")}">
    <defs><marker id="dg-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>
    ${paths.join("")}${nodes.join("")}
  </svg>`;
}

export function mountProjects(root: HTMLElement) {
  // draw each diagram into its placeholder (replaces the noscript fallback)
  root.querySelectorAll<HTMLElement>(".proj-dg[data-dg]").forEach((el) => {
    el.innerHTML = diagram(DIAGRAMS[el.dataset.dg!]);
  });
  // connections light up one after another while the diagram scrolls through
  root.querySelectorAll<SVGSVGElement>(".projects .dg").forEach((svg) => {
    const edges = svg.querySelectorAll(".dg-edge");
    const nodes = svg.querySelectorAll(".dg-node");
    if (calm) {
      svg.classList.add("lit");
      return;
    }
    const tl = gsap.timeline({ scrollTrigger: { trigger: svg, start: "top 75%", end: "bottom 45%", scrub: true } });
    tl.from(nodes, { opacity: 0.25, stagger: 0.1, duration: 0.2 }, 0);
    edges.forEach((e, i) => tl.fromTo(e, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: "none" }, 0.1 + i * 0.25));
  });
}
