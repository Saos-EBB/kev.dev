// /tryout: who I am as a scroll experience. One three.js stage; every scene
// assembles out of flying parts, holds while you read, then blows apart into
// the next with a camera whip while the smoke floods the screen. Copy below is either mine
// from the rest of the site (about-content.ts, projects-data.ts) or live data
// (/api/hours). Lab page, not linked from anywhere.
import "@fontsource/dela-gothic-one/index.css";
import "./tryout.css";
import * as THREE from "three";
import { BG, clamp, ease, prepare } from "./kit";
import { buildScenes, type Hours } from "./scenes";
import { createSmoke } from "./smoke";
import { LOOK, LOOK_NAME, LOOK_NAMES } from "./looks";

document.documentElement.dataset.look = LOOK_NAME;
for (const [k, val] of Object.entries(LOOK.css)) document.documentElement.style.setProperty(k, val);

const PLAYLIST = "https://www.youtube.com/playlist?list=PLZO2GLmkfiMg";

// One card per scene, same order as buildScenes(). Each gets a big kanji (real
// words, translated in the side column), a red seal with the scene's number
// and a paper label with the German copy.
type Card = { side: "l" | "r"; kanji: string; read: string; seal: string; html: string };
const CARDS: Card[] = [
  { side: "l", kanji: "執念", read: "shūnen · Verbissenheit", seal: "序", html: `<h2>Kevin Schaberl</h2><p>Ich arbeite verbissen. Scroll, ich zeig dir wo, wann und warum.</p>` },
  { side: "l", kanji: "作業場", read: "sagyōba · Werkstatt", seal: "一", html: `<h2>Ein m²</h2><p>Zwischen Riesenbett und Kleiderstangen, auf knapp einem Quadratmeter Tisch: Collegeblock, ein paar Stifte, ein Monitor, der Laptop auf seinem Halter, Maus und Tastatur.</p>` },
  { side: "r", kanji: "時間", read: "jikan · Zeit", seal: "二", html: `<h2>Rund um die Uhr</h2><p data-hours>Meine Commits nach Uhrzeit werden geladen …</p>` },
  { side: "l", kanji: "一服", read: "ippuku · eine rauchen", seal: "三", html: `<h2>Am Balkon</h2><p>Laptop, Red Bull, Zigarette.</p>` },
  { side: "r", kanji: "音楽", read: "ongaku · Musik", seal: "四", html: `<h2>Beim Bauen</h2><p>Was läuft, während ich baue:</p><p><a href="${PLAYLIST}" target="_blank" rel="noopener">Playlist auf YouTube öffnen ↗</a></p>${import.meta.env.DEV ? `<p class="tr-open">[OFFEN: Genres / Artists, die hier stehen sollen]</p>` : ""}` },
  { side: "l", kanji: "休息", read: "kyūsoku · Pause", seal: "五", html: `<h2>Auf der Couch</h2><p>Füße am Couchtisch, der Pitbull neben mir.</p>` },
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
  { side: "l", kanji: "息子", read: "musuko · Sohn", seal: "七", html: `<h2>Mein Sohn</h2><p>Ausgleich zum Coden und Lernen finde ich in der Natur und bei meiner Familie, allen voran bei meinem Sohn.</p><p>Er will an meine Tastatur, sobald ich daran sitze — also habe ich ihm den Oskalizer gebaut.</p>` },
  { side: "l", kanji: "続く", read: "tsuzuku · geht weiter", seal: "終", html: `<h2>Und weiter</h2><p><a href="/adhdActivated">zur Hauptseite</a> · <a href="/links">alle Links</a></p>` },
];

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- DOM ----------------------------------------------------------------------
const stage = document.createElement("div");
stage.className = "tr-stage";
const grain = document.createElement("div");
grain.className = "tr-grain";
const cardsEl = document.createElement("div");
cardsEl.className = "tr-cards";
const progress = document.createElement("div");
progress.className = "tr-progress";
progress.innerHTML = "<i></i>";
const spacer = document.createElement("div");
spacer.className = "tr-scroll";
spacer.style.height = `${CARDS.length * 160}vh`;
// look switcher, only while we're choosing
const switcher = document.createElement("nav");
switcher.className = "tr-looks";
switcher.innerHTML = LOOK_NAMES.map((n) => `<a href="?look=${n}"${n === LOOK_NAME ? ' aria-current="true"' : ""}>${n}</a>`).join("");
document.body.append(stage, grain, cardsEl, progress, spacer, switcher);
const smoke = createSmoke(stage);
const cards = CARDS.map((c) => {
  const el = document.createElement("section");
  el.className = "tr-card";
  el.dataset.side = c.side;
  el.innerHTML = `<div class="tr-kanji" lang="ja">${c.kanji}</div><div class="tr-seal" lang="ja">${c.seal}</div><div class="tr-read">${c.read}</div><div class="tr-label">${c.html}</div>`;
  cardsEl.append(el);
  return el;
});

// --- three ----------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setClearColor(BG, 0); // the smoke canvas shows through
stage.append(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(BG, 9, 26);
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 100);
const { list, setHours } = buildScenes();
const assemble = list.map((s) => {
  scene.add(s.root);
  return prepare(s.root);
});

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // phones: step back so the room fits the narrow screen
  camera.userData.back = w < h ? 1.45 : 1;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

// --- live commit hours ------------------------------------------------------------
fetch("/api/hours")
  .then((r) => (r.ok ? r.json() : null))
  .then((h: (Hours & { total: number; span: string }) | null) => {
    const p = cards[2].querySelector<HTMLElement>("[data-hours]")!;
    if (!h) {
      p.textContent = "Wann ich committe, zeigt die Uhr. (Daten gerade nicht erreichbar.)";
      return;
    }
    setHours(h);
    const night = [21, 22, 23, 0, 1, 2].reduce((a, i) => a + h.hours[i], 0);
    const pct = Math.round((night / h.total) * 100);
    p.innerHTML = `${h.total.toLocaleString("de-AT")} Commits${h.span ? ` (${h.span.replace("last", "letzte").replace("months", "Monate")})` : ""}, jeder Balken eine Stunde. Spitze um <b>${h.peak}:00</b>. ${pct} % zwischen 21 und 3 Uhr.`;
  })
  .catch(() => {});

// --- scroll → scenes -------------------------------------------------------------
const N = list.length;
const IN = 0.28, OUT = 0.72; // of each scene's stretch: assemble until IN, fly apart after OUT
let shown = 0; // smoothed scroll position in scenes
const tmp = new THREE.Vector3(), look = new THREE.Vector3();
const t0 = performance.now();

function frame() {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const target = clamp(scrollY / max) * (N - 0.001);
  shown += (target - shown) * (calm ? 1 : 0.09);
  const i = Math.floor(shown), f = shown - i;
  const t = (performance.now() - t0) / 1000;

  // how assembled each scene is
  list.forEach((s, k) => {
    let e = 0;
    if (k === i) {
      e = 1;
      if (f < IN && k > 0) e = f / IN;
      if (f > OUT && k < N - 1) e = 1 - (f - OUT) / (1 - OUT);
    }
    assemble[k](e, calm);
    if (e > 0) s.tick?.(t, f);
  });

  // camera: from this scene's pose to the next across the seam, with a whip
  const cur = list[i], next = list[Math.min(N - 1, i + 1)], prev = list[Math.max(0, i - 1)];
  let a = cur, b = cur, k = 0, seam = 0;
  if (f > OUT && i < N - 1) { a = cur; b = next; k = 0.5 * ((f - OUT) / (1 - OUT)); seam = (f - OUT) / (1 - OUT); }
  else if (f < IN && i > 0) { a = prev; b = cur; k = 0.5 + 0.5 * (f / IN); seam = 1 - f / IN; }
  const s = ease(k);
  look.lerpVectors(a.look, b.look, s);
  tmp.lerpVectors(a.cam, b.cam, s).sub(look).multiplyScalar(camera.userData.back);
  // slow orbit while holding, a hard swing over the seam
  const orbit = (f - 0.5) * 0.5 + (calm ? 0 : Math.sin(seam * Math.PI) * 1.4 * (i % 2 ? 1 : -1));
  tmp.applyAxisAngle(THREE.Object3D.DEFAULT_UP, orbit);
  camera.position.copy(look).add(tmp);
  camera.lookAt(look);
  if (!calm) {
    camera.rotation.z += Math.sin(seam * Math.PI) * 0.5 * (i % 2 ? -1 : 1);
    camera.fov = 45 + Math.sin(seam * Math.PI) * 30;
    camera.updateProjectionMatrix();
  }

  // the smoke floods the screen at the seam and covers the cut
  const seamPeak = Math.max(0, 1 - Math.abs(seam - 1) * 1.6);
  smoke(calm ? 0 : t, calm ? 0 : ease(seamPeak), shown * 0.6);

  cards.forEach((c, n) => c.classList.toggle("on", n === i && (n === 0 || f > IN * 0.7) && (f < OUT + 0.05 || n === N - 1)));
  (progress.firstChild as HTMLElement).style.width = `${(shown / (N - 0.001)) * 100}%`;

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
