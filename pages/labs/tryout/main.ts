// /tryout: who I am as a scroll experience, drawn in ink. Every scene is a
// photo turned into an ink drawing that draws itself in while you scroll; the
// smoke floods the screen between two scenes and hides the cut (stage.ts).
// Copy is either mine from the rest of the site (about-content.ts,
// projects-data.ts) or live data (/api/hours). Lab page, not linked anywhere.
import "@fontsource/dela-gothic-one/index.css";
import "./tryout.css";
import type * as THREE from "three";
import { createStage, type Placement } from "./stage";
import { renderRoom, type Room } from "./rooms";
import { LOOK, LOOK_NAME, LOOK_NAMES } from "./looks";

document.documentElement.dataset.look = LOOK_NAME;
for (const [k, val] of Object.entries(LOOK.css)) document.documentElement.style.setProperty(k, val);

const PLAYLIST = "https://www.youtube.com/playlist?list=PLZO2GLmkfiMg";

// One card per scene. Each gets a big kanji (real
// words, translated in the side column), a red seal with the scene's number
// and a paper label with the German copy. `photo` is drawn in ink (stage.ts):
// a real photo (me, my son, the dog), or "room:…", rebuilt (rooms.ts) so no
// photo of home goes online. Missing photos just leave the paper empty.
type Card = { side: "l" | "r"; kanji: string; read: string; seal: string; html: string; photo?: string };
const CARDS: Card[] = [
  { side: "l", kanji: "執念", photo: "/face-dots/face-front.webp", read: "shūnen · Verbissenheit", seal: "序", html: `<h2>Kevin Schaberl</h2><p>Ich arbeite verbissen. Scroll, ich zeig dir wo, wann und warum.</p>` },
  { side: "l", kanji: "作業場", photo: "room:bude", read: "sagyōba · Werkstatt", seal: "一", html: `<h2>Ein m²</h2><p>Zwischen Riesenbett und Kleiderstangen, auf knapp einem Quadratmeter Tisch: Collegeblock, ein paar Stifte, ein Monitor, der Laptop auf seinem Halter, Maus und Tastatur.</p>` },
  { side: "r", kanji: "時間", read: "jikan · Zeit", seal: "二", html: `<h2>Rund um die Uhr</h2><p data-hours>Meine Commits nach Uhrzeit werden geladen …</p>` },
  { side: "l", kanji: "一服", photo: "room:balkon", read: "ippuku · eine rauchen", seal: "三", html: `<h2>Am Balkon</h2><p>Laptop, Red Bull, Zigarette.</p>` },
  { side: "r", kanji: "音楽", read: "ongaku · Musik", seal: "四", html: `<h2>Beim Bauen</h2><p>Was läuft, während ich baue:</p><p><a href="${PLAYLIST}" target="_blank" rel="noopener">Playlist auf YouTube öffnen ↗</a></p>${import.meta.env.DEV ? `<p class="tr-open">[OFFEN: Genres / Artists, die hier stehen sollen]</p>` : ""}` },
  { side: "l", kanji: "休息", photo: "/tryout/hund.jpg", read: "kyūsoku · Pause", seal: "五", html: `<h2>Auf der Couch</h2><p>Füße am Couchtisch, der Pitbull neben mir.</p>` },
  {
    side: "r",
    kanji: "創造",
    read: "sōzō · erschaffen",
    seal: "六",
    html: `<h2>Was ich baue</h2><p>Alles entsteht aus einem von zwei Gründen: Entweder brauche ich es selbst, oder ich will dabei etwas lernen.</p><ul>
      <li><b>YourBrand</b> — Wollte lernen, wie man Software modular baut und ein echtes Produkt mit Businesslogik auf die Beine stellt.</li>
      <li><b>TschoBBo</b> — Keine Lust auf repetitive Bewerbungssuche — und dabei Scraping, LLM und Regex lernen.</li>
      <li><b>kev.dev</b> — Ein Portfolio, das man erlebt statt liest — und in dem jedes Element einen Grund hat.</li>
      <li><b>Loadtest</b> — Wissen statt raten, wie viel YourBrand aushält.</li>
      <li><b>ReleaseWatcher</b> — Wissen, wann was Neues rauskommt, ohne fünf Seiten abzuklappern.</li>
    </ul>`,
  },
  { side: "l", kanji: "息子", photo: "/tryout/sohn.jpg", read: "musuko · Sohn", seal: "七", html: `<h2>Mein Sohn</h2><p>Ausgleich zum Coden und Lernen finde ich in der Natur und bei meiner Familie, allen voran bei meinem Sohn.</p><p>Er will an meine Tastatur, sobald ich daran sitze — also habe ich ihm den Oskalizer gebaut.</p>` },
  { side: "l", kanji: "続く", read: "tsuzuku · geht weiter", seal: "終", html: `<h2>Und weiter</h2><p><a href="/adhdActivated">zur Hauptseite</a> · <a href="/links">alle Links</a></p>` },
];

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

// --- DOM ----------------------------------------------------------------------
const el = (tag: string, cls: string, html = "") => {
  const e = document.createElement(tag);
  e.className = cls;
  e.innerHTML = html;
  return e;
};
const stageEl = el("div", "tr-stage");
const cardsEl = el("div", "tr-cards");
const progress = el("div", "tr-progress", "<i></i>");
const spacer = el("div", "tr-scroll");
spacer.style.height = `${CARDS.length * 160}vh`;
// look switcher, only while we're choosing
const switcher = el("nav", "tr-looks", LOOK_NAMES.map((n) => `<a href="?look=${n}"${n === LOOK_NAME ? ' aria-current="true"' : ""}>${n}</a>`).join(""));
document.body.append(stageEl, el("div", "tr-grain"), cardsEl, progress, spacer, switcher);
const cards = CARDS.map((c) => {
  const card = el("section", "tr-card", `<div class="tr-kanji" lang="ja">${c.kanji}</div><div class="tr-seal" lang="ja">${c.seal}</div><div class="tr-read">${c.read}</div><div class="tr-label">${c.html}</div>`);
  card.dataset.side = c.side;
  cardsEl.append(card);
  return card;
});

// --- when I commit: 24 brush strokes in a circle ----------------------------------
const HOURS = 2; // the card that gets the clock
const clock = el("div", "tr-clock");
cards[HOURS].prepend(clock);
fetch("/api/hours")
  .then((r) => (r.ok ? r.json() : null))
  .then((h: { hours: number[]; peak: number; total: number; span: string } | null) => {
    const p = cards[HOURS].querySelector<HTMLElement>("[data-hours]")!;
    if (!h) {
      p.textContent = "Wann ich committe, zeigt sonst diese Uhr. Die Daten sind gerade nicht erreichbar.";
      return;
    }
    const max = Math.max(...h.hours, 1);
    const strokes = h.hours.map((n, i) => {
      const a = (i / 24) * Math.PI * 2;
      const r0 = 120, r1 = r0 + 20 + (n / max) * 150;
      const [s, c] = [Math.sin(a), -Math.cos(a)];
      return `<line x1="${s * r0}" y1="${c * r0}" x2="${s * r1}" y2="${c * r1}"${i === h.peak ? ' class="peak"' : ""}/>`;
    });
    const labels = [0, 6, 12, 18].map((i) => {
      const a = (i / 24) * Math.PI * 2;
      return `<text x="${Math.sin(a) * 96}" y="${-Math.cos(a) * 96 + 5}">${i}</text>`;
    });
    clock.innerHTML = `<svg viewBox="-300 -300 600 600" aria-hidden="true"><filter id="brush"><feTurbulence baseFrequency=".05" numOctaves="2"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter><g filter="url(#brush)"><circle r="112"/>${strokes.join("")}</g>${labels.join("")}</svg>`;
    const night = [21, 22, 23, 0, 1, 2].reduce((a, i) => a + h.hours[i], 0);
    p.innerHTML = `${h.total.toLocaleString("de-AT")} Commits${h.span ? ` (${h.span.replace("last", "letzte").replace("months", "Monate")})` : ""}, jeder Strich eine Stunde. Spitze um <b>${h.peak}:00</b>. ${Math.round((night / h.total) * 100)} % zwischen 21 und 3 Uhr.`;
  })
  .catch(() => {});

// --- stage ---------------------------------------------------------------------
const stage = createStage(stageEl);
const textures: (THREE.Texture | null)[] = CARDS.map(() => null);
CARDS.forEach((c, i) => {
  if (!c.photo) return;
  // "room:…" is rebuilt and rendered (rooms.ts), anything else is a photo
  if (c.photo.startsWith("room:")) textures[i] = stage.fromCanvas(renderRoom(c.photo.slice(5) as Room));
  else stage.load(c.photo).then((tx) => (textures[i] = tx));
});

// Where the drawing goes: beside the label, away from the kanji; on a phone
// between the kanji and the label.
function placement(i: number): Placement | null {
  const tx = textures[i];
  const img = tx?.image as { width: number; height: number } | undefined;
  if (!img) return null;
  const W = innerWidth, H = innerHeight, phone = W < 700;
  const box = phone
    ? { x: 16, y: H * 0.14, w: W - 32, h: H * 0.46 }
    : CARDS[i].side === "l"
      ? { x: W * 0.3, y: H * 0.05, w: W * 0.5, h: H * 0.9 }
      : { x: W * 0.2, y: H * 0.05, w: W * 0.5, h: H * 0.9 };
  const s = Math.min(box.w / img.width, box.h / img.height);
  const w = img.width * s, h = img.height * s;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

// --- scroll → scenes -------------------------------------------------------------
const N = CARDS.length;
const IN = 0.28, OUT = 0.72; // of each scene's stretch: drawn in until IN, smoke takes it after OUT
let shown = 0; // smoothed scroll position in scenes
const t0 = performance.now();

function frame() {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const target = clamp(scrollY / max) * (N - 0.001);
  shown += (target - shown) * (calm ? 1 : 0.09);
  const i = Math.floor(shown), f = shown - i;
  const t = (performance.now() - t0) / 1000;

  // how far into the seam to the previous/next scene
  let seam = 0;
  if (f > OUT && i < N - 1) seam = (f - OUT) / (1 - OUT);
  else if (f < IN && i > 0) seam = 1 - f / IN;
  const peak = Math.max(0, 1 - Math.abs(seam - 1) * 1.6);

  // the drawing draws itself in after the smoke clears; the first one on load
  let reveal = clamp((f - IN * 0.4) / 0.4) * 1.1;
  if (i === 0) reveal = Math.max(reveal, clamp(t / 2.2) * 1.1);
  if (calm) reveal = 1.1;

  stage.draw({ t: calm ? 0 : t, burst: calm ? 0 : ease(peak), drift: shown * 0.6, reveal, tex: textures[i], at: placement(i) });

  cards.forEach((c, n) => c.classList.toggle("on", n === i && (n === 0 || f > IN * 0.7) && (f < OUT + 0.05 || n === N - 1)));
  (progress.firstChild as HTMLElement).style.width = `${(shown / (N - 0.001)) * 100}%`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
