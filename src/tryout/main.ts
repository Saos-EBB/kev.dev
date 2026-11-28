// /tryout: who I am as a scroll experience. One three.js stage; every scene
// assembles out of flying parts, holds while you read, then blows apart into
// the next with a camera whip and a striped flash. Copy below is either mine
// from the rest of the site (about-content.ts, projects-data.ts) or live data
// (/api/hours). Lab page, not linked from anywhere.
import "./tryout.css";
import * as THREE from "three";
import { BG, clamp, ease, prepare } from "./kit";
import { buildScenes, type Hours } from "./scenes";

const PLAYLIST = "https://www.youtube.com/playlist?list=PLZO2GLmkfiMg";

// One card per scene, same order as buildScenes().
const CARDS: { side: "l" | "r" | "c"; html: string }[] = [
  { side: "c", html: `<div class="tr-kicker">kev.dev · tryout</div><h2>Kevin <em>Schaberl</em></h2><p>Ich arbeite verbissen. Scroll, ich zeig dir wo, wann und warum.</p>` },
  { side: "l", html: `<div class="tr-kicker">01 · wo</div><h2>Ein <em>m²</em></h2><p>Zwischen Riesenbett und Kleiderstangen, auf knapp einem Quadratmeter Tisch: Collegeblock, ein paar Stifte, ein Monitor, der Laptop auf seinem Halter, Maus und Tastatur.</p>` },
  { side: "r", html: `<div class="tr-kicker">02 · wann</div><h2>Rund um <em>die Uhr</em></h2><p data-hours>Meine Commits nach Uhrzeit werden geladen …</p>` },
  { side: "l", html: `<div class="tr-kicker">03 · oder</div><h2>Am <em>Balkon</em></h2><p>Laptop, Red Bull, Zigarette.</p>` },
  { side: "r", html: `<div class="tr-kicker">04 · im ohr</div><h2>Beim <em>Bauen</em></h2><p>Was läuft, während ich baue:</p><p><a href="${PLAYLIST}" target="_blank" rel="noopener">Playlist auf YouTube öffnen ↗</a></p>${import.meta.env.DEV ? `<p class="tr-open">[OFFEN: Genres / Artists, die hier stehen sollen]</p>` : ""}` },
  { side: "l", html: `<div class="tr-kicker">05 · oder</div><h2>Auf der <em>Couch</em></h2><p>Füße am Couchtisch, der Pitbull neben mir.</p>` },
  {
    side: "r",
    html: `<div class="tr-kicker">06 · was &amp; warum</div><h2>Was ich <em>baue</em></h2><p>Alles entsteht aus einem von zwei Gründen: Entweder brauche ich es selbst, oder ich will dabei etwas lernen.</p><ul>
      <li><b>YourBrand</b> — Wollte lernen, wie man Software modular baut und ein echtes Produkt mit Businesslogik auf die Beine stellt.</li>
      <li><b>TschoBBo</b> — Keine Lust auf repetitive Bewerbungssuche — und dabei Scraping, LLM und Regex lernen.</li>
      <li><b>kev.dev</b> — Ein Portfolio, das man erlebt statt liest — und in dem jedes Element einen Grund hat.</li>
      <li><b>Loadtest</b> — Wissen statt raten, wie viel YourBrand aushält.</li>
      <li><b>ReleaseWatcher</b> — Wissen, wann was Neues rauskommt, ohne fünf Seiten abzuklappern.</li>
    </ul>`,
  },
  { side: "l", html: `<div class="tr-kicker">07 · wofür</div><h2>Mein <em>Sohn</em></h2><p>Ausgleich zum Coden und Lernen finde ich in der Natur und bei meiner Familie, allen voran bei meinem Sohn.</p><p>Er will an meine Tastatur, sobald ich daran sitze — also habe ich ihm den Oskalizer gebaut.</p>` },
  { side: "l", html: `<div class="tr-kicker">08 · das bin ich</div><h2>Und <em>weiter</em> geht's</h2><p><a href="/adhdActivated">zur Hauptseite</a> · <a href="/links">alle Links</a></p>` },
];

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- DOM ----------------------------------------------------------------------
const stage = document.createElement("div");
stage.className = "tr-stage";
const flash = document.createElement("div");
flash.className = "tr-flash";
const cardsEl = document.createElement("div");
cardsEl.className = "tr-cards";
const progress = document.createElement("div");
progress.className = "tr-progress";
progress.innerHTML = "<i></i>";
const spacer = document.createElement("div");
spacer.className = "tr-scroll";
spacer.style.height = `${CARDS.length * 160}vh`;
document.body.append(stage, flash, cardsEl, progress, spacer);
const cards = CARDS.map((c) => {
  const el = document.createElement("section");
  el.className = "tr-card";
  el.dataset.side = c.side;
  el.innerHTML = c.html;
  cardsEl.append(el);
  return el;
});

// --- three ----------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setClearColor(BG);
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

  // the striped flash peaks right at the seam
  const seamPeak = Math.max(0, 1 - Math.abs(seam - 1) * 4);
  flash.style.opacity = calm ? "0" : String(seamPeak * 0.85);
  flash.style.setProperty("--tilt", `${(i * 37) % 180}deg`);

  cards.forEach((c, n) => c.classList.toggle("on", n === i && (n === 0 || f > IN * 0.7) && (f < OUT + 0.05 || n === N - 1)));
  (progress.firstChild as HTMLElement).style.width = `${(shown / (N - 0.001)) * 100}%`;

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
