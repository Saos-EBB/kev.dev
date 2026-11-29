// Section 4 "Projekte": per project a system diagram (SVG nodes + paths, the
// connections light up while you scroll, stroke-dashoffset), next to it what
// makes it special and what annoyed me. All copy is mine from
// projects-data.ts (points = special, challenge = annoyed), cut to max. three
// sentences; the diagrams follow the pipelines described there.
import "./sections.css";
import gsap from "gsap";
import { holo } from "./holo";

type Node = { id: string; label: string; sub?: string; x: number; y: number };
type Project = {
  title: string;
  kind: string;
  special: string[];
  annoyed: string;
  nodes: Node[];
  edges: [string, string][];
  link?: { label: string; href: string };
};

const PROJECTS: Project[] = [
  {
    title: "TschoBBo",
    kind: "Bewerbungs-Bot",
    special: [
      "Scrapt österreichische Jobbörsen, filtert per Regex oder JEV, einem kleinen lokalen Modell",
      "Schreibt Anschreiben lokal mit llama.cpp und Gemma 4 — keine Cloud",
      "Versand bleibt bewusst manuell",
    ],
    annoyed:
      "Ich habe viel zu lange am LLM-Filter herumprobiert, obwohl klar war, dass er für eine Aufgabe zu langsam ist, die ein Regex in Sekunden löst. Die Lehre habe ich mitgenommen: das Sprachmodell nur dort einsetzen, wo es wirklich etwas bringt — beim Anschreiben, nicht beim Filtern.",
    nodes: [
      { id: "boards", label: "Jobbörsen", x: 60, y: 60 },
      { id: "scrape", label: "Scraper", sub: "Playwright", x: 200, y: 60 },
      { id: "filter", label: "Filter", sub: "Regex · JEV", x: 340, y: 60 },
      { id: "letter", label: "Anschreiben", sub: "llama.cpp · Gemma 4", x: 340, y: 180 },
      { id: "review", label: "Review", sub: "ich", x: 200, y: 180 },
      { id: "gmail", label: "Gmail-Entwurf", x: 60, y: 180 },
    ],
    edges: [["boards", "scrape"], ["scrape", "filter"], ["filter", "letter"], ["letter", "review"], ["review", "gmail"]],
    link: { label: "GitHub", href: "https://github.com/Saos-EBB/JoBBoT" },
  },
  {
    title: "Loadtest",
    kind: "Lastgenerator in C++",
    special: [
      "Eigener Lastgenerator in C++17: feste Rate, epoll, keep-alive, keine Libraries",
      "Gewichteter Nutzer-Mix über einen Katalog von 200 YourBrand-Endpunkten, 101 davon unter Last",
      "„check“ als Regel vor jeder größeren Änderung: bestanden nur ohne 5xx und in jedem p95-Budget",
    ],
    annoyed:
      "Die Engpässe lagen selten dort, wo ich sie vermutet habe. bcrypt beim Login blockierte den Thread-Pool und bremste alle anderen Routen mit, eine Admin-Route lieferte 34 MB pro Aufruf, und im Chat stellte die Node-Uhr Zeitstempel vor dem Datenbank-Commit aus, was unter Last Hunderte 500er erzeugte. Jeder Fix kam erst, nachdem der Lasttest das Problem sichtbar gemacht hatte.",
    nodes: [
      { id: "target", label: "Ziel", sub: "target.sh", x: 60, y: 60 },
      { id: "engine", label: "Engine", sub: "C++17 · epoll", x: 200, y: 60 },
      { id: "nginx", label: "nginx", x: 340, y: 60 },
      { id: "api", label: "YourBrand", sub: "Backend", x: 340, y: 180 },
      { id: "check", label: "check", sub: "5xx · p95", x: 200, y: 180 },
    ],
    edges: [["target", "engine"], ["engine", "nginx"], ["nginx", "api"], ["api", "check"], ["check", "engine"]],
  },
  {
    title: "AniScript",
    kind: "Userscript (adaptiert, dann neu geschrieben)",
    special: [
      "Komplett neu geschrieben: ~1000 statt ~5000 Zeilen",
      "Autoplay, Intro-Skip, Auto-nächste-Folge, Skip-Hotkeys, Fortschritt",
      "Jede Debug-Erkenntnis als Kommentar direkt im Code",
    ],
    annoyed:
      "Lange ein Render-Bug mit Darstellungsfehlern — Ursache war nicht das Script, sondern der Userscript-Manager unter Braves Umstieg von Manifest V2 auf V3. Der Wechsel von Violentmonkey zu ScriptCat hat's behoben, das mit MV3 sauber zurechtkam.",
    nodes: [
      { id: "site", label: "Streaming-Seite", sub: "Player im iframe", x: 60, y: 120 },
      { id: "mgr", label: "ScriptCat", sub: "Manifest V3", x: 200, y: 120 },
      { id: "play", label: "Autoplay", x: 340, y: 40 },
      { id: "skip", label: "Intro-Skip", x: 340, y: 120 },
      { id: "prog", label: "Fortschritt", x: 340, y: 200 },
    ],
    edges: [["site", "mgr"], ["mgr", "play"], ["mgr", "skip"], ["mgr", "prog"]],
  },
  {
    title: "Oskalizer",
    kind: "Tastatur-Spielplatz für meinen Sohn",
    special: [
      "Tastatur und Maus werden exklusiv übernommen: er hämmert, das System bleibt unangetastet",
      "Erst bunte Kleckse, jetzt Buchstaben mit Tier und Stimme: „A wie Affe“",
      "Modus Tippen: er schreibt, Enter liest es ihm vor",
    ],
    annoyed:
      "Gehämmert wird schneller, als eine Stimme sprechen kann. Die Sprache wird pro Taste in einem eigenen Thread berechnet, jeder Auftrag bekommt eine Nummer, und was veraltet ist, wird verworfen — sonst hinkt der Ton dem Kind hinterher.",
    nodes: [
      { id: "keys", label: "Tastatur + Maus", sub: "evdev, exklusiv", x: 60, y: 120 },
      { id: "app", label: "Oskalizer", sub: "Python · pygame", x: 200, y: 120 },
      { id: "screen", label: "Vollbild", sub: "Buchstabe + Tier", x: 340, y: 50 },
      { id: "tts", label: "Piper TTS", sub: "Thread pro Taste", x: 340, y: 190 },
    ],
    edges: [["keys", "app"], ["app", "screen"], ["app", "tts"]],
  },
];

const NODE_W = 118, NODE_H = 46;

function diagram(p: Project) {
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
  root.insertAdjacentHTML(
    "beforeend",
    `<section class="sec projects" aria-labelledby="projects-title">
      <header class="sec-head">
        ${holo("作")}
        <div>
          <p class="sec-kicker">作 · tsukuru · machen</p>
          <h2 id="projects-title">Projekte</h2>
          <p class="sec-lead">[KEVIN: Auswahl bestätigen. Noch ohne Texte im Repo: SAOS Hyprland-Desktop, Zombie-Incremental (Godot), Text-Roguelike, Streaming-Userscripts]</p>
        </div>
      </header>
      ${PROJECTS.map(
        (p, i) => `<article class="proj${i % 2 ? " proj-flip" : ""}">
          <div class="proj-dg">${diagram(p)}</div>
          <div class="proj-text">
            <p class="sec-kicker">${p.kind}</p>
            <h3>${p.title}</h3>
            <h4>Was es besonders macht</h4>
            <ul>${p.special.map((s) => `<li>${s}</li>`).join("")}</ul>
            <h4>Was mich genervt hat</h4>
            <p>${p.annoyed}</p>
            ${p.link ? `<a class="proj-link" href="${p.link.href}" target="_blank" rel="noopener">${p.link.label} ↗</a>` : ""}
          </div>
        </article>`,
      ).join("")}
    </section>`,
  );
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
