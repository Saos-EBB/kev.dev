// LAB: the projects page's playground, "Playground. It all really runs."
// (replaces the old .lab-demos window grid in show.ts). Four things on one
// stage, picked by tabs (a list on desktop, a strip on a phone):
//
// 1. the wireframe renderer, live (demo-renderer.ts, a copy of the main
//    page's widget made to sit in a scrolling page). Desktop: mounted once
//    the section comes near the screen. Phone: a preview until "Start live";
// 2. the bootcamp's Java games as mini games: pick one, it runs in one
//    console (demo-java.ts → java-runner.ts / CheerpJ). Nothing of CheerpJ
//    or the console chunk loads before a game is started, and CheerpJ not
//    before the visitor agreed (the same consent as the main page's widget);
// 3. Frost Grind, my browser game: what and why, its screens, a link out;
// 4. FaceDots, live (packages/face-dots with the prepared face). Desktop:
//    mounted near the screen. Phone: a preview until tapped.
//
// demosHtml() is the markup, mountDemos() wires it inside .ai-page (which
// scrolls, not the window: the observers use it as their root).

import { projectCards } from "../../../src/projects/projects-data";
import { esc } from "../../../src/projects/project-cards";
import { hasConsent, grantConsent } from "../../../src/core/consent";
import { UI } from "../../../src/i18n/ui";
import { live } from "../../../src/i18n";
import type { DemoRenderer } from "./demo-renderer";
import type { JavaConsole } from "./demo-java";
import "./demos.css";

const byId = (id: string) => projectCards.find((c) => c.id === id)!;

const T = live({
  de: {
    head: "Spielwiese.", em: "Alles läuft echt.", lead: "Keine Screenshots: die echten Programme, direkt im Browser. Links wählen, rechts ausprobieren.", leadPhone: "Keine Screenshots: die echten Programme, direkt im Browser. Oben wählen, darunter ausprobieren.",
    tabs: "Was ausprobieren", tRenderer: "3D ohne Bibliothek", tGames: "Java im Browser", tDots: "Foto zu Punkten", tFrost: "Browser-Game · Link",
    live: "live",
    startLive: "▶ Live starten",
    rKind: "3D ohne Bibliothek · läuft hier",
    rHint: "Ziehen dreht · Klick rein, dann zoomt das Mausrad · Esc gibt die Seite zurück",
    rChain: "Von der Datei zum Modell",
    rCt: "Das Schädel-CT in groß ↗",
    jKind: "Java · Bootcamp · im Browser",
    jTitle: "Mini-Games",
    jLead: "Vier Konsolenspiele aus dem Bootcamp, original Java, unverändert. Sie laufen über CheerpJ direkt hier im Browser. Die Ausgabe der Programme ist Deutsch, so wie ich sie damals geschrieben hab.",
    jPick: "Spiel wählen",
    jIdle: "Wähl ein Spiel und drück Start.",
    jPlay: "▶ Start",
    jRestart: "Neu starten",
    jStop: "Stopp",
    jCode: "Code auf GitHub",
    fKind: "Browser-Game · Prototyp",
    fDesk: "nur Desktop",
    fProto: "Prototyp",
    fWhat: "Was es ist", fWhy: "Warum",
    fOpen: "Frost Grind spielen ↗",
    fPhone: "Spielbar nur am Desktop. Die Screens zeigen, wie es aussieht.",
    dKind: "Tool · Foto zu Punkten · läuft hier",
    dHint: "Mit der Maus durchwischen: die Punkte weichen aus und federn zurück.",
    dHintTouch: "Tippen: die Punkte weichen aus und federn zurück.",
    dTry: "Mit eigenem Foto ausprobieren →",
  },
  en: {
    head: "Playground.", em: "It all really runs.", lead: "No screenshots: the real programs, right in the browser. Pick on the left, try on the right.", leadPhone: "No screenshots: the real programs, right in the browser. Pick at the top, try below.",
    tabs: "What to try", tRenderer: "3D without a library", tGames: "Java in the browser", tDots: "Photo to dots", tFrost: "Browser game · link",
    live: "live",
    startLive: "▶ Start live",
    rKind: "3D without a library · runs here",
    rHint: "Drag to turn · click in, then the wheel zooms · Esc gives the page back",
    rChain: "From file to model",
    rCt: "The skull CT, big ↗",
    jKind: "Java · bootcamp · in the browser",
    jTitle: "Mini games",
    jLead: "Four console games from the bootcamp, original Java, unchanged. They run here in the browser through CheerpJ. The programs talk German, the way I wrote them back then.",
    jPick: "Pick a game",
    jIdle: "Pick a game and press start.",
    jPlay: "▶ Start",
    jRestart: "Restart",
    jStop: "Stop",
    jCode: "Code on GitHub",
    fKind: "Browser game · prototype",
    fDesk: "desktop only",
    fProto: "prototype",
    fWhat: "What it is", fWhy: "Why",
    fOpen: "Play Frost Grind ↗",
    fPhone: "Playable on desktop only. The screens show what it looks like.",
    dKind: "Tool · photo to dots · runs here",
    dHint: "Sweep through with the mouse: the dots dodge and spring back.",
    dHintTouch: "Tap: the dots dodge and spring back.",
    dTry: "Try it with your own photo →",
  },
});

// The four programs that are games (java/Launcher.java runs them by id).
// Game of Life is a simulation, RPN, cipher and library are tools — they stay
// in the main page's widget.
type Game = { id: string; name: string; line: string; how: string; file: string };
const GAMES = live<Game[]>({
  de: [
    { id: "zahlenraten", name: "Zahlenraten", file: "ZahlenRatenV2.java", line: "Mensch gegen Roboter: wer zuerst die Zahl von 0 bis 100 trifft. Der Roboter rät nicht wild, er halbiert mit jedem Hinweis den Bereich.", how: "Zahl eintippen, Enter" },
    { id: "mastermind", name: "Mastermind", file: "MasterMind.java", line: "Knack den Code aus vier Ziffern. Nach jedem Versuch sagt dir das Brett, wie nah du dran bist.", how: "4 Ziffern von 1 bis 6, z. B. 1234" },
    { id: "minesweeper", name: "Minesweeper", file: "MinesweaperV2.java", line: "Mit Twist: du rätst, wo keine Mine liegt. Je nach Feldwert geht 1×1, 3×3 oder 5×5 auf.", how: "Koordinate wie A3" },
    { id: "pokemon", name: "Pokémon", file: "src/Logik/GameEngine.java", line: "Ein kleines Kampfsystem: Pokémon, Attacken und Typ-Stärken kommen aus Dateien, der Schaden wird daraus berechnet.", how: "Name eintippen, dann Zahlen wählen" },
  ],
  en: [
    { id: "zahlenraten", name: "Number duel", file: "ZahlenRatenV2.java", line: "Human vs. robot: who hits the number from 0 to 100 first. The robot doesn't guess wildly, it halves the range with every hint.", how: "Type a number, Enter" },
    { id: "mastermind", name: "Mastermind", file: "MasterMind.java", line: "Crack the four-digit code. After every try the board tells you how close you are.", how: "4 digits from 1 to 6, e.g. 1234" },
    { id: "minesweeper", name: "Minesweeper", file: "MinesweaperV2.java", line: "With a twist: you guess where there's no mine. Depending on the field, 1×1, 3×3 or 5×5 opens up.", how: "A coordinate like A3" },
    { id: "pokemon", name: "Pokémon", file: "src/Logik/GameEngine.java", line: "A small battle system: Pokémon, attacks and type strengths are read from files, the damage is calculated from them.", how: "Type a name, then pick numbers" },
  ],
});

// Frost Grind, from the links page (src/links/links.ts, GAMES).
const FROST_URL = "https://saosgonegametry02.vercel.app";
const FROST = live({
  de: {
    what: "Ein Browser-Game, das ich aus Spaß mache: AoE-Grinden wie der Mage in WoW Classic als Roguelike, mit Level-Karten, Runen, Relikten und Gear, das man an der Figur sieht. Zwei Klassen, generierte Maps in fünf Themes, Portale und eine Weltkarte. Der Prototyp ist fast fertig, gerade läuft der Feinschliff an Maps, Items und Kosmetik.",
    why: "Es verbindet, was ich an Games mag, und ich probiere aus, was sich gut anfühlt: welche Spells, welches Balancing. Die meisten Zahlen sind noch Platzhalter, es kann sich also jederzeit alles ändern.",
    shots: ["Das Menü: Figur, Mods und Mob-Modus", "Belagerung: die Mobs kommen vom Rand", "Level-Up: eine von vier Karten", "Die Weltkarte: fünf Gebiete, jedes öffnet das nächste", "Das Charakterfenster mit Gear-Slots und Inventar", "Ein Run beginnt im Wald"],
  },
  en: {
    what: "A browser game I make for fun: AoE grinding like the mage in WoW Classic as a roguelike, with level-up cards, runes, relics and gear you can see on the character. Two classes, generated maps in five themes, portals and a world map. The prototype is nearly done, right now I'm polishing maps, items and cosmetics.",
    why: "It combines what I like about games, and I'm trying out what feels good: which spells, which balancing. Most numbers are still placeholders, so anything can change at any time.",
    shots: ["The menu: character, mods and mob mode", "Siege: the mobs come from the edge", "Level up: one of four cards", "The world map: five areas, each unlocks the next", "The character window with gear slots and inventory", "A run starts in the forest"],
  },
});

const chrome = (label: string, extra = "") =>
  `<div class="lab-chrome"><i></i><i></i><i></i><span>${label}</span>${extra}</div>`;
const liveDot = () => `<b class="dx-live" aria-hidden="true">● ${T.live}</b>`;

const rendererHtml = (phone: boolean) => {
  const c = byId("renderer");
  const gh = c.links?.find((l) => l.href?.includes("github.com"))?.href;
  return `
  <article class="dx-panel dx-renderer" id="dx-p-renderer" role="tabpanel" aria-labelledby="dx-t-renderer" data-panel="renderer">
    <div class="dx-win">
      ${chrome("renderer · canvas 2d", liveDot())}
      <div class="dx-stage dx-stage--renderer" data-dx="renderer">
        ${phone ? `<div class="dx-preview"><svg class="dx-cube" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 10 90 35 90 75 50 95 10 75 10 35z"/><path d="M50 10v45M10 35l40 20 40-20M50 55v40"/></svg><button type="button" class="lab-pill lab-pill--solid" data-dx-start="renderer">${T.startLive}</button></div>` : ""}
      </div>
    </div>
    <div class="dx-text" data-lenis-prevent>
      <p class="lab-kind">${T.rKind}</p>
      <h3>${esc(c.title)}</h3>
      <p class="lab-claim">${esc(c.claim)}</p>
      ${c.points?.length ? `<ul class="lab-points">${c.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      <p class="dx-chain" aria-label="${T.rChain}"><span>.dcm</span>→<span>.stl</span>→<span>modell.js</span>→<span>canvas</span></p>
      <div class="lab-ctas">
        <a class="lab-pill" href="/ct-look" target="_blank" rel="noopener noreferrer">${T.rCt}</a>
        ${gh ? `<a class="lab-pill" href="${esc(gh)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>` : ""}
      </div>
    </div>
  </article>`;
};

const arcadeHtml = () => `
  <article class="dx-panel dx-arcade" id="dx-p-games" role="tabpanel" aria-labelledby="dx-t-games" data-panel="games" hidden>
    <div class="dx-win dx-console" data-state="idle">
      ${chrome("java Launcher _", `<button type="button" class="dxj-btn" data-dxj="restart" disabled>${T.jRestart}</button><button type="button" class="dxj-btn" data-dxj="stop" disabled>${T.jStop}</button>`)}
      <div class="dxj-screen">
        <pre class="dxj-out" role="log" aria-live="off" aria-label="${UI.gOutput}" tabindex="0" data-lenis-prevent></pre>
        <div class="dxj-idle"><span>$ java Launcher <b>█</b></span><span>${T.jIdle}</span></div>
        <div class="dxj-consent" hidden>
          <p>${UI.gConsentText}</p>
          <div class="lab-ctas">
            <button type="button" class="lab-pill lab-pill--solid" data-dxj="consent">${UI.gConsentStart}</button>
            <a class="lab-pill" href="/datenschutz" target="_blank" rel="noopener noreferrer">${UI.consentPrivacy}</a>
          </div>
        </div>
      </div>
      <form class="dxj-in">
        <label><span aria-hidden="true">›</span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${UI.gInput}" disabled /></label>
      </form>
      <div class="dxj-keys" role="group" aria-label="${UI.gKeys}" hidden></div>
      <p class="dxj-status" aria-live="polite"></p>
      <p class="dxj-credit">${UI.gCredit} <a href="https://cheerpj.com" target="_blank" rel="noopener noreferrer">CheerpJ</a>.</p>
    </div>
    <div class="dx-text" data-lenis-prevent>
      <p class="lab-kind">${T.jKind}</p>
      <h3>${T.jTitle}</h3>
      <p class="lab-claim">${T.jLead}</p>
      <div class="dx-games" role="group" aria-label="${T.jPick}">
        ${GAMES.map((g, i) => `
          <button type="button" class="dx-game" data-game="${g.id}" aria-pressed="false">
            <span class="dx-game-n">0${i + 1}</span>
            <strong>${esc(g.name)}</strong>
            <span class="dx-game-go">${T.jPlay}</span>
            <span class="dx-game-line">${esc(g.line)}</span>
            <span class="dx-game-how"><kbd>${esc(g.how)}</kbd></span>
          </button>`).join("")}
      </div>
    </div>
  </article>`;

const frostHtml = (phone: boolean) => `
  <article class="dx-panel dx-frost" id="dx-p-frost" role="tabpanel" aria-labelledby="dx-t-frost" data-panel="frost" hidden>
    <div class="dx-win">
      ${chrome("saosgonegametry02.vercel.app")}
      <div class="dx-frost-main">
        <img src="/more-stuff/frost-1.webp" alt="${esc(FROST.shots[0])}" width="1280" height="800" loading="lazy" decoding="async">
      </div>
      <p class="dx-frost-cap">${esc(FROST.shots[0])}</p>
      <div class="dx-frost-thumbs">
        ${FROST.shots.map((alt, i) => `<button type="button" data-shot="${i}" aria-label="${esc(alt)}" aria-pressed="${i === 0}"><img src="/more-stuff/frost-${i + 1}.webp" alt="" loading="lazy" decoding="async"></button>`).join("")}
      </div>
    </div>
    <div class="dx-text" data-lenis-prevent>
      <p class="lab-kind">${T.fKind}</p>
      <h3>Frost Grind</h3>
      <p class="dx-badges"><span>${T.fProto}</span><span>${T.fDesk}</span></p>
      <h4>${T.fWhat}</h4>
      <p>${esc(FROST.what)}</p>
      <h4>${T.fWhy}</h4>
      <p>${esc(FROST.why)}</p>
      ${phone ? `<p class="dx-note">${T.fPhone}</p>` : ""}
      <div class="lab-ctas"><a class="lab-pill lab-pill--solid" href="${FROST_URL}" target="_blank" rel="noopener noreferrer">${T.fOpen}</a></div>
    </div>
  </article>`;

const dotsHtml = (phone: boolean) => {
  const c = byId("facedots");
  const gh = c.links?.find((l) => l.href?.includes("github.com"))?.href;
  return `
  <article class="dx-panel dx-dots" id="dx-p-dots" role="tabpanel" aria-labelledby="dx-t-dots" data-panel="dots" hidden>
    <div class="dx-win">
      ${chrome("facedots · canvas 2d", liveDot())}
      <div class="dx-stage dx-stage--dots" data-dx="dots">
        <canvas aria-hidden="true"></canvas>
        ${phone ? `<div class="dx-preview"><span class="dx-dotface" aria-hidden="true"></span><button type="button" class="lab-pill lab-pill--solid" data-dx-start="dots">${T.startLive}</button></div>` : ""}
      </div>
    </div>
    <div class="dx-text" data-lenis-prevent>
      <p class="lab-kind">${T.dKind}</p>
      <h3>${esc(c.title)}</h3>
      <p class="lab-claim">${esc(c.claim)}</p>
      <p class="dx-note">${phone ? T.dHintTouch : T.dHint}</p>
      <div class="lab-ctas">
        <a class="lab-pill" href="/lessAdhd#projects">${T.dTry}</a>
        ${gh ? `<a class="lab-pill" href="${esc(gh)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>` : ""}
      </div>
    </div>
  </article>`;
};

type Tab = "renderer" | "games" | "dots" | "frost";
const tabList = (): { id: Tab; name: string; line: string }[] => [
  { id: "renderer", name: byId("renderer").title, line: T.tRenderer },
  { id: "games", name: T.jTitle, line: T.tGames },
  { id: "dots", name: byId("facedots").title, line: T.tDots },
  { id: "frost", name: "Frost Grind", line: T.tFrost },
];

// One stage instead of four blocks: the list on the left picks what runs on
// the right (on a phone the list is a strip of tabs above it).
export function demosHtml(phone: boolean): string {
  return `
    <section class="lab-demos lab-dx${phone ? " lab-dx--phone" : ""}" id="spielwiese">
      <div class="lab-sec-h"><h2 class="lab-display">${T.head}<br><em>${T.em}</em></h2><p>${phone ? T.leadPhone : T.lead}</p></div>
      <div class="dx-play">
        <div class="dx-tabs" role="tablist" aria-label="${T.tabs}" aria-orientation="${phone ? "horizontal" : "vertical"}">
          ${tabList().map((t, i) => `
            <button type="button" class="dx-tab" role="tab" id="dx-t-${t.id}" aria-controls="dx-p-${t.id}" data-tab="${t.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
              <span class="dx-tab-n">0${i + 1}</span>
              <strong>${esc(t.name)}</strong>
              <span class="dx-tab-line">${esc(t.line)}</span>
            </button>`).join("")}
        </div>
        <div class="dx-panels">
          ${rendererHtml(phone)}
          ${arcadeHtml()}
          ${dotsHtml(phone)}
          ${frostHtml(phone)}
        </div>
      </div>
    </section>`;
}

export function mountDemos(page: HTMLElement, scrollTo: (y: number) => void): { stop(): void } {
  const root = page.querySelector<HTMLElement>(".lab-dx");
  if (!root) return { stop() {} };
  const phone = root.classList.contains("lab-dx--phone");
  let stopped = false;
  const observers: IntersectionObserver[] = [];

  // ── renderer ──
  const rStage = root.querySelector<HTMLElement>('[data-dx="renderer"]')!;
  let renderer: DemoRenderer | null = null;
  let rSeen = false;
  const startRenderer = () => {
    if (renderer || rStage.dataset.loading) return;
    rStage.dataset.loading = "1";
    import("./demo-renderer").then((m) => {
      if (stopped) return;
      rStage.innerHTML = "";
      renderer = m.mount(rStage, T.rHint);
      renderer.visible(rSeen && current === "renderer");
    }).catch(() => delete rStage.dataset.loading);
  };

  // ── FaceDots ──
  const dStage = root.querySelector<HTMLElement>('[data-dx="dots"]')!;
  let dots: { destroy(): void; scatter(): void } | null = null;
  const startDots = () => {
    if (dots || dStage.dataset.loading) return;
    dStage.dataset.loading = "1";
    Promise.all([import("../../../packages/face-dots/src"), import("../../../src/projects/face-dots-site")]).then(([fd, site]) => {
      if (stopped) return;
      dStage.querySelector(".dx-preview")?.remove();
      const canvas = dStage.querySelector("canvas")!;
      const d = fd.createFaceDots(canvas, { interactive: phone ? "all" : "mouse", columns: 80, fit: 0.92 });
      dots = d;
      return fd.loadImage(site.faceUrl("front")).then((img) => !stopped && d.setImage(img, { scatter: true }));
    }).catch(() => delete dStage.dataset.loading);
  };

  // ── the stage's tabs ──
  let current: Tab = "renderer";
  const tabs = [...root.querySelectorAll<HTMLButtonElement>("[data-tab]")];
  const panels = [...root.querySelectorAll<HTMLElement>("[data-panel]")];
  // A text column that doesn't fit fades out at the bottom until scrolled to its end.
  const texts = [...root.querySelectorAll<HTMLElement>(".dx-panel > .dx-text")];
  const markMore = () => texts.forEach((t) => t.classList.toggle("has-more", t.scrollHeight - t.scrollTop - t.clientHeight > 4));
  texts.forEach((t) => t.addEventListener("scroll", markMore, { passive: true }));
  const fit = new ResizeObserver(markMore);
  texts.forEach((t) => fit.observe(t));
  const open = (id: Tab, focus = false) => {
    current = id;
    tabs.forEach((t) => {
      const on = t.dataset.tab === id;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
      if (on && phone) t.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    panels.forEach((p) => (p.hidden = p.dataset.panel !== id));
    markMore();
    renderer?.visible(rSeen && id === "renderer");
    // Desktop: FaceDots mounts the first time its tab is opened.
    if (id === "dots" && !phone) startDots();
  };
  tabs.forEach((t) => t.addEventListener("click", () => open(t.dataset.tab as Tab)));
  root.querySelector(".dx-tabs")!.addEventListener("keydown", (e) => {
    const k = (e as KeyboardEvent).key;
    const step = k === "ArrowDown" || k === "ArrowRight" ? 1 : k === "ArrowUp" || k === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.dataset.tab === current);
    open(tabs[(i + step + tabs.length) % tabs.length].dataset.tab as Tab, true);
  });

  // "Try it live" from the list further down (show.ts): open the tab, then
  // scroll so the stage fills the screen.
  const onTry = (e: Event) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-try]");
    if (!b) return;
    open(b.dataset.try as Tab);
    const play = root.querySelector<HTMLElement>(".dx-play")!;
    // phone: land on the tab strip, below the page's bars
    const pad = phone ? 110 : Math.max(16, (page.clientHeight - play.offsetHeight) / 2);
    scrollTo(page.scrollTop + play.getBoundingClientRect().top - page.getBoundingClientRect().top - pad);
  };
  page.addEventListener("click", onTry);

  // Desktop: the renderer mounts once near the screen (the page scrolls, so it's the root).
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || phone) return;
    startRenderer();
    near.disconnect();
  }, { root: page, rootMargin: "400px 0px" });
  near.observe(rStage);
  observers.push(near);
  // The renderer only turns by itself while it's actually seen.
  const seen = new IntersectionObserver(([e]) => {
    rSeen = e.isIntersecting;
    renderer?.visible(rSeen && current === "renderer");
  }, { root: page });
  seen.observe(rStage);
  observers.push(seen);

  root.querySelectorAll<HTMLButtonElement>("[data-dx-start]").forEach((b) =>
    b.addEventListener("click", () => {
      b.disabled = true;
      if (b.dataset.dxStart === "renderer") startRenderer();
      else startDots();
    }),
  );

  // ── Frost Grind's screens ──
  const frost = root.querySelector<HTMLElement>(".dx-frost")!;
  const fImg = frost.querySelector<HTMLImageElement>(".dx-frost-main img")!;
  const fCap = frost.querySelector<HTMLElement>(".dx-frost-cap")!;
  frost.querySelector(".dx-frost-thumbs")!.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-shot]");
    if (!b) return;
    const i = Number(b.dataset.shot);
    fImg.src = `/more-stuff/frost-${i + 1}.webp`;
    fImg.alt = FROST.shots[i];
    fCap.textContent = FROST.shots[i];
    frost.querySelectorAll("[data-shot]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  });

  // ── the mini games ──
  const box = root.querySelector<HTMLElement>(".dx-console")!;
  const title = box.querySelector<HTMLElement>(".lab-chrome > span")!;
  const consent = box.querySelector<HTMLElement>(".dxj-consent")!;
  const restart = box.querySelector<HTMLButtonElement>('[data-dxj="restart"]')!;
  const stopBtn = box.querySelector<HTMLButtonElement>('[data-dxj="stop"]')!;
  const gameButtons = [...root.querySelectorAll<HTMLButtonElement>("[data-game]")];
  let java: JavaConsole | null = null;
  let javaLoading: Promise<JavaConsole> | null = null;
  let game = "";

  const launch = (id: string) => {
    consent.hidden = true;
    box.dataset.state = "loading";
    restart.disabled = false;
    stopBtn.disabled = false;
    javaLoading ??= import("./demo-java").then((m) => (java = m.createConsole(box)));
    javaLoading.then((c) => !stopped && game === id && c.play(id)).catch(() => {
      javaLoading = null;
      box.querySelector(".dxj-status")!.textContent = UI.gStartError;
    });
  };
  const pick = (id: string) => {
    game = id;
    gameButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.game === id)));
    title.textContent = `java Launcher ${id}`;
    if (!hasConsent("cheerpj")) {
      java?.stop();
      box.dataset.state = "consent";
      consent.hidden = false;
      return;
    }
    launch(id);
    // phone: the games list sits above the console, so bring the console up
    if (phone) box.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  gameButtons.forEach((b) => b.addEventListener("click", () => pick(b.dataset.game!)));
  box.addEventListener("click", (e) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>("[data-dxj]")?.dataset.dxj;
    if (act === "consent") {
      grantConsent("cheerpj");
      if (game) launch(game);
    } else if (act === "restart" && game) launch(game);
    else if (act === "stop") {
      java?.stop();
      stopBtn.disabled = true;
    }
  });

  return {
    stop() {
      stopped = true;
      page.removeEventListener("click", onTry);
      fit.disconnect();
      observers.forEach((o) => o.disconnect());
      renderer?.stop();
      dots?.destroy();
      java?.stop();
    },
  };
}
