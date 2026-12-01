// Section 2 "Das bin ich": scenes, hardly any text, laid out as one manga
// page: drawings and two looping drawn clips (tools/assets.sh), cut along
// diagonals with even gutters, some bleeding off the page edge, one inset
// overlapping the others. Each picture fills its panel completely (cropped
// like CSS cover, the cut hides the rest). My son is never recognizable:
// the 息子 seal sits over his face. The heading is static (index.html); the
// panels stay generated here: geometry, cuts and the hashed asset URLs are data.
import "./sections.css";
import "./scenes.css";
import gsap from "gsap";
// me throwing him up, drawn as a manga panel (his face under the seal, tools/assets.sh)
import wurfTone from "../../assets/styled/wurf-drawn-tone.webp";
import wurfAvifS from "../../assets/styled/wurf-drawn-600.avif";
import wurfAvifL from "../../assets/styled/wurf-drawn-1024.avif";
import wurfWebpS from "../../assets/styled/wurf-drawn-600.webp";
import wurfWebpL from "../../assets/styled/wurf-drawn-1024.webp";
// drawn by an image model from my photo (his face sent as a blank square, tools/assets.sh)
import drawnTone from "../../assets/styled/selfie-hund-tone.webp";
import drawnAvifS from "../../assets/styled/selfie-hund-600.avif";
import drawnAvifL from "../../assets/styled/selfie-hund-1086.avif";
import drawnWebpS from "../../assets/styled/selfie-hund-600.webp";
import drawnWebpL from "../../assets/styled/selfie-hund-1086.webp";
// cooking, drawn as a manga panel (only my hands in it, tools/assets.sh)
import kochenTone from "../../assets/styled/kochen-drawn-tone.webp";
import kochenAvifS from "../../assets/styled/kochen-drawn-600.avif";
import kochenAvifM from "../../assets/styled/kochen-drawn-1100.avif";
import kochenAvifL from "../../assets/styled/kochen-drawn-1536.avif";
import kochenWebpS from "../../assets/styled/kochen-drawn-600.webp";
import kochenWebpM from "../../assets/styled/kochen-drawn-1100.webp";
import kochenWebpL from "../../assets/styled/kochen-drawn-1536.webp";
// coding at my desk, first-person (only my hands in it, tools/assets.sh)
import codenTone from "../../assets/styled/coden-drawn-tone.webp";
import codenAvifS from "../../assets/styled/coden-drawn-600.avif";
import codenAvifM from "../../assets/styled/coden-drawn-1100.avif";
import codenAvifL from "../../assets/styled/coden-drawn-1536.avif";
import codenWebpS from "../../assets/styled/coden-drawn-600.webp";
import codenWebpM from "../../assets/styled/coden-drawn-1100.webp";
import codenWebpL from "../../assets/styled/coden-drawn-1536.webp";
// two skate tricks as drawn frame sequences, looping (GIF → video, tools/assets.sh)
import skate1Webm from "../../assets/styled/skate-1.webm";
import skate1Mp4 from "../../assets/styled/skate-1.mp4";
import skate1Poster from "../../assets/styled/skate-1-poster.webp";
import skate2Webm from "../../assets/styled/skate-2.webm";
import skate2Mp4 from "../../assets/styled/skate-2.mp4";
import skate2Poster from "../../assets/styled/skate-2-poster.webp";
import quatschWebm from "../../assets/styled/quatsch.webm";
import quatschMp4 from "../../assets/styled/quatsch.mp4";
import quatschPoster from "../../assets/styled/quatsch-poster.webp";
import { calm } from "./motion";
import { tHtml, type Key } from "./i18n";

type Seal = { x: number; y: number; size: number };
// a finished drawing: grayscale, multiplied onto paper + an accent wash
type Drawn = { avif: [string, string]; webp: [string, string]; tone: string; w: number; h: number; label: Key; /** its width beside the others from 761 px, in vw (for sizes: the browser picks the smallest file that is still sharp) */ vw: number;
  /** a width between the two (desktop, ~900-1100 px shown) */ mid?: { w: number; avif: string; webp: string }; seal?: Seal };
// a drawn frame sequence on a loop, multiplied onto paper like a drawing
// delay: ms before its first start, so the clips beside each other don't move in step
type Clip = { webm: string; mp4: string; poster: string; w: number; h: number; label: Key; delay?: number };
type Pt = [number, number];
// Geometry in page units: the page is PAGE_W × PAGE_H, x/y may run past it
// (bleed). box = [x, y, w, h], cut = the panel's outline (absolute points
// inside the box), cap = top-left of the caption. Neighbouring cuts run
// parallel, GUTTER apart.
// focus: which part of the picture stays when it's cropped (0..1, default centre)
// stamp = bottom-right corner of my stamp (default: just inside the panel's
// bottom-right, never past the page edge); stampLow: on phones it stays at
// the bottom too (else top-right)
type Panel = { caption: Key; box: [number, number, number, number]; cut: Pt[]; cap: Pt; stamp?: Pt; stampLow?: boolean; focus?: Pt; inset?: boolean; drawn?: Drawn; clip?: Clip };

const PAGE_W = 1300;
const PAGE_H = 1750;

// caption and label are keys into the dictionaries (i18n/de.ts)
// the drawings large (they have the resolution), the clips small (~550 px)
const PANELS: Panel[] = [
  {
    caption: "scenes.coden",
    box: [-60, 0, 840, 560],
    cut: [[-60, 0], [780, 0], [760, 540], [-60, 560]],
    cap: [16, 16],
    drawn: {
      avif: [codenAvifS, codenAvifL], webp: [codenWebpS, codenWebpL], tone: codenTone, w: 1536, h: 1024, vw: 62,
      mid: { w: 1100, avif: codenAvifM, webp: codenWebpM },
      label: "scenes.coden.alt",
    },
  },
  {
    caption: "scenes.spielen",
    box: [757, -20, 603, 1120],
    cut: [[799, -20], [1360, -20], [1360, 1100], [757, 1100]],
    cap: [822, 8],
    stampLow: true, // on phones the top-right is his seal
    drawn: {
      avif: [wurfAvifS, wurfAvifL], webp: [wurfWebpS, wurfWebpL], tone: wurfTone, w: 1024, h: 1956, vw: 47,
      label: "scenes.spielen.alt",
      seal: { x: 57.5, y: 5.05, size: 6.5 }, // just over his face, seen from the side
    },
  },
  {
    caption: "scenes.kochen",
    box: [-60, 558, 820, 567],
    cut: [[-60, 578], [760, 558], [739, 1105], [-60, 1125]],
    cap: [16, 1074],
    drawn: {
      avif: [kochenAvifS, kochenAvifL], webp: [kochenWebpS, kochenWebpL], tone: kochenTone, w: 1536, h: 1024, vw: 63,
      mid: { w: 1100, avif: kochenAvifM, webp: kochenWebpM },
      label: "scenes.kochen.alt",
    },
  },
  {
    caption: "scenes.hund",
    box: [-60, 1130, 470, 610],
    cut: [[-60, 1143], [410, 1131], [392, 1740], [-60, 1740]],
    cap: [16, 1700],
    stamp: [370, 1680], // above the caption
    drawn: {
      avif: [drawnAvifS, drawnAvifL], webp: [drawnWebpS, drawnWebpL], tone: drawnTone, w: 1086, h: 1448, vw: 36,
      label: "scenes.hund.alt",
      seal: { x: 71, y: 36, size: 47 }, // over the blank square where his face was
    },
  },
  {
    caption: "scenes.skate",
    box: [419, 1118, 541, 282],
    cut: [[428, 1130], [960, 1118], [960, 1400], [420, 1400]],
    cap: [444, 1140],
    focus: [0.5, 0],
    clip: { webm: skate2Webm, mp4: skate2Mp4, poster: skate2Poster, w: 842, h: 464, label: "scenes.skate.alt" },
  },
  {
    caption: "scenes.quatsch",
    box: [410, 1418, 550, 322],
    cut: [[419, 1418], [960, 1418], [960, 1740], [410, 1740]],
    cap: [434, 1700],
    focus: [0.5, 0],
    clip: { webm: quatschWebm, mp4: quatschMp4, poster: quatschPoster, w: 560, h: 320, label: "scenes.quatsch.alt" },
  },
  {
    caption: "scenes.noch",
    box: [930, 1190, 400, 364],
    cut: [[930, 1190], [1330, 1190], [1330, 1554], [930, 1554]],
    cap: [946, 1206],
    focus: [0.5, 0],
    inset: true, // laid over the corners of the others, tilted
    clip: { webm: skate1Webm, mp4: skate1Mp4, poster: skate1Poster, w: 538, h: 488, label: "scenes.noch.alt", delay: 900 },
  },
];

const sealHtml = (s?: Seal) =>
  s ? `<div class="art-seal" style="left:${s.x}%;top:${s.y}%;width:${s.size}%;--seal:${s.size}" aria-hidden="true"><span lang="ja">息子</span></div>` : "";

const srcset = (d: Drawn, f: "avif" | "webp") => [`${d[f][0]} 600w`, d.mid && `${d.mid[f]} ${d.mid.w}w`, `${d[f][1]} ${d.w}w`].filter(Boolean).join(", ");
const drawnHtml = (d: Drawn) => `
  <div class="art art-drawn" style="--ar:${d.w}/${d.h};--m:url(${d.tone})">
    <picture>
      <source type="image/avif" srcset="${srcset(d, "avif")}" sizes="(max-width: 760px) 92vw, ${d.vw}vw">
      <img src="${d.webp[1]}" srcset="${srcset(d, "webp")}" sizes="(max-width: 760px) 92vw, ${d.vw}vw"
        width="${d.w}" height="${d.h}" loading="lazy" decoding="async" alt="${tHtml(d.label)}" data-i18n-attr="alt:${d.label}">
    </picture>
    ${sealHtml(d.seal)}
  </div>`;

const clipHtml = (c: Clip) => `
  <div class="art art-clip" style="--ar:${c.w}/${c.h}">
    <video data-delay="${c.delay ?? 0}" muted loop playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen noplaybackrate noremoteplayback" preload="none" poster="${c.poster}" width="${c.w}" height="${c.h}" aria-label="${tHtml(c.label)}" data-i18n-attr="aria-label:${c.label}">
      <source src="${c.webm}" type="video/webm">
      <source src="${c.mp4}" type="video/mp4">
    </video>
  </div>`;

// my stamp in the corner of every panel: whoever screenshots a picture takes it along
const stampHtml = (style: string, low?: boolean) => `<div class="wm${low ? " wm-low" : ""}" style="${style}" aria-hidden="true"><span class="wm-seal" lang="ja">我</span><span class="wm-name">© Kevin Schaberl</span></div>`;
const STAMP_IN = 30; // page units from the panel's edge

const pct = (v: number, of: number) => `${+((v / of) * 100).toFixed(3)}%`;

function panelHtml(p: Panel) {
  const [x, y, w, h] = p.box;
  const media = p.clip ?? p.drawn!;
  const place = `left:${pct(x, PAGE_W)};top:${pct(y, PAGE_H)};width:${pct(w, PAGE_W)};height:${pct(h, PAGE_H)}`;
  const cut = p.cut.map(([px, py]) => `${pct(px - x, w)} ${pct(py - y, h)}`).join(",");
  const cap = `left:${pct(p.cap[0] - x, w)};top:${pct(p.cap[1] - y, h)}`;
  const [fx, fy] = p.focus ?? [0.5, 0.5];
  const [sx, sy] = p.stamp ?? [Math.min(x + w, PAGE_W) - STAMP_IN, y + h - STAMP_IN];
  const stamp = stampHtml(`right:${pct(x + w - sx, w)};bottom:${pct(y + h - sy, h)}`, p.stampLow);
  return `<figure class="panel${p.inset ? " panel-inset" : ""}" style="${place};--ar:${media.w}/${media.h}">
    <div class="panel-in" style="--cut:polygon(${cut});--fx:${fx};--fy:${fy}">${p.clip ? clipHtml(p.clip) : drawnHtml(p.drawn!)}${stamp}</div>
    <figcaption style="${cap}" data-i18n="${p.caption}">${tHtml(p.caption)}</figcaption>
  </figure>`;
}

export function mountScenes(root: HTMLElement) {
  // the heading is in index.html; the panels are laid out from the geometry above
  const page = root.querySelector<HTMLElement>(".scenes-page")!;
  page.style.setProperty("--page-ar", `${PAGE_W}/${PAGE_H}`);
  page.innerHTML = PANELS.map(panelHtml).join("");
  playClips(root);
  if (calm) return;
  // panels slam in one after another, like turning to the page
  gsap.utils.toArray<HTMLElement>(".scenes .panel").forEach((el, i) => {
    gsap.from(el, {
      y: 80, rotate: i % 2 ? 3 : -3, opacity: 0, duration: 0.6, ease: "back.out(1.6)",
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });
}

// the clips loop only while on screen (and load only then). Never a player
// UI (no controls, nothing to download from): with calm motion, or if the
// browser blocks autoplay, they stay on their first frame and a tap on the
// panel starts or stops them.
function playClips(root: HTMLElement) {
  const clips = [...root.querySelectorAll<HTMLVideoElement>(".art-clip video")];
  for (const v of clips) {
    v.closest<HTMLElement>(".art-clip")!.addEventListener("click", () => (v.paused ? v.play().catch(() => {}) : v.pause()));
  }
  if (calm) return;
  const waiting = new Map<HTMLVideoElement, number>();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      clearTimeout(waiting.get(v));
      if (!e.isIntersecting) { v.pause(); continue; }
      // the first start waits its delay; later ones (scrolled back) go at once
      const delay = v.played.length ? 0 : Number(v.dataset.delay);
      waiting.set(v, setTimeout(() => v.play().catch(() => {}), delay)); // autoplay blocked: the tap above starts it
    }
  }, { rootMargin: "100px" });
  for (const v of clips) io.observe(v);
}
