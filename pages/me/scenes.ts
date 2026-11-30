// Section 2 "Das bin ich": scenes, hardly any text, laid out as one manga
// page: drawings and two looping drawn clips (tools/assets.sh), cut along
// diagonals with even gutters, some bleeding off the page edge, one inset
// overlapping the others. Each picture fills its panel completely (cropped
// like CSS cover, the cut hides the rest). My son is never recognizable:
// the 息子 seal sits over his face.
import "./sections.css";
import "./scenes.css";
import gsap from "gsap";
import { holo } from "./holo";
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
import kochenAvifL from "../../assets/styled/kochen-drawn-1536.avif";
import kochenWebpS from "../../assets/styled/kochen-drawn-600.webp";
import kochenWebpL from "../../assets/styled/kochen-drawn-1536.webp";
// coding at my desk, first-person (only my hands in it, tools/assets.sh)
import codenTone from "../../assets/styled/coden-drawn-tone.webp";
import codenAvifS from "../../assets/styled/coden-drawn-600.avif";
import codenAvifL from "../../assets/styled/coden-drawn-1536.avif";
import codenWebpS from "../../assets/styled/coden-drawn-600.webp";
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

type Seal = { x: number; y: number; size: number };
// a finished drawing: grayscale, multiplied onto paper + an accent wash
type Drawn = { avif: [string, string]; webp: [string, string]; tone: string; w: number; h: number; label: string; seal?: Seal };
// a drawn frame sequence on a loop, multiplied onto paper like a drawing
type Clip = { webm: string; mp4: string; poster: string; w: number; h: number; label: string };
type Pt = [number, number];
// Geometry in page units: the page is PAGE_W × PAGE_H, x/y may run past it
// (bleed). box = [x, y, w, h], cut = the panel's outline (absolute points
// inside the box), cap = top-left of the caption. Neighbouring cuts run
// parallel, GUTTER apart.
// focus: which part of the picture stays when it's cropped (0..1, default centre)
type Panel = { caption: string; box: [number, number, number, number]; cut: Pt[]; cap: Pt; focus?: Pt; inset?: boolean; drawn?: Drawn; clip?: Clip };

const PAGE_W = 1300;
const PAGE_H = 1750;

// the drawings large (they have the resolution), the clips small (~550 px)
const PANELS: Panel[] = [
  {
    caption: "Coden",
    box: [-60, 0, 840, 560],
    cut: [[-60, 0], [780, 0], [760, 540], [-60, 560]],
    cap: [16, 16],
    drawn: {
      avif: [codenAvifS, codenAvifL], webp: [codenWebpS, codenWebpL], tone: codenTone, w: 1536, h: 1024,
      label: "Aus meiner Sicht: meine Hände auf der Tastatur, am Bildschirm Code, als Manga-Zeichnung",
    },
  },
  {
    caption: "Spielen",
    box: [757, -20, 603, 1120],
    cut: [[799, -20], [1360, -20], [1360, 1100], [757, 1100]],
    cap: [822, 8],
    drawn: {
      avif: [wurfAvifS, wurfAvifL], webp: [wurfWebpS, wurfWebpL], tone: wurfTone, w: 1024, h: 1956,
      label: "Ich werfe meinen Sohn in die Luft, als Manga-Zeichnung",
      seal: { x: 57.5, y: 5.05, size: 6.5 }, // just over his face, seen from the side
    },
  },
  {
    caption: "Kochen: Fleisch im Teig (Lasagne, Dim Sum, Gyoza, Schnitzel)",
    box: [-60, 558, 820, 567],
    cut: [[-60, 578], [760, 558], [739, 1105], [-60, 1125]],
    cap: [16, 1074],
    drawn: {
      avif: [kochenAvifS, kochenAvifL], webp: [kochenWebpS, kochenWebpL], tone: kochenTone, w: 1536, h: 1024,
      label: "Meine Hände falten Dim Sum, daneben Udon mit knusprigem Schnitzel und Erbsen, als Manga-Zeichnung",
    },
  },
  {
    caption: "mit meinem Sohn und dem Hund",
    box: [-60, 1130, 470, 610],
    cut: [[-60, 1143], [410, 1131], [392, 1740], [-60, 1740]],
    cap: [16, 1700],
    drawn: {
      avif: [drawnAvifS, drawnAvifL], webp: [drawnWebpS, drawnWebpL], tone: drawnTone, w: 1086, h: 1448,
      label: "Ich mit rausgestreckter Zunge, mein Hund und mein Sohn, gezeichnet",
      seal: { x: 71, y: 36, size: 47 }, // over the blank square where his face was
    },
  },
  {
    caption: "Skate-Trick",
    box: [419, 1118, 541, 282],
    cut: [[428, 1130], [960, 1118], [960, 1400], [420, 1400]],
    cap: [444, 1140],
    focus: [0.5, 0],
    clip: { webm: skate2Webm, mp4: skate2Mp4, poster: skate2Poster, w: 842, h: 464, label: "Ich springe mit dem Skateboard einen Trick vor einer Betonbank, als Manga-Bildfolge" },
  },
  {
    caption: "Quatsch mit meinem Sohn",
    box: [410, 1418, 550, 322],
    cut: [[419, 1418], [960, 1418], [960, 1740], [410, 1740]],
    cap: [434, 1700],
    focus: [0.5, 0],
    clip: { webm: quatschWebm, mp4: quatschMp4, poster: quatschPoster, w: 560, h: 320, label: "Ich und mein Sohn albern herum und tanzen, sein Gesicht unter einer gezeichneten Maske, als Manga-Bildfolge" },
  },
  {
    caption: "noch einer",
    box: [930, 1190, 400, 364],
    cut: [[930, 1190], [1330, 1190], [1330, 1554], [930, 1554]],
    cap: [946, 1206],
    focus: [0.5, 0],
    inset: true, // laid over the corners of the others, tilted
    clip: { webm: skate1Webm, mp4: skate1Mp4, poster: skate1Poster, w: 538, h: 488, label: "Ich springe mit dem Skateboard einen Trick im Skatepark, als Manga-Bildfolge" },
  },
];

const sealHtml = (s?: Seal) =>
  s ? `<div class="art-seal" style="left:${s.x}%;top:${s.y}%;width:${s.size}%;--seal:${s.size}" aria-hidden="true"><span lang="ja">息子</span></div>` : "";

const drawnHtml = (d: Drawn) => `
  <div class="art art-drawn" style="--ar:${d.w}/${d.h};--m:url(${d.tone})">
    <picture>
      <source type="image/avif" srcset="${d.avif[0]} 600w, ${d.avif[1]} ${d.w}w" sizes="(max-width: 760px) 92vw, 60vw">
      <img src="${d.webp[1]}" srcset="${d.webp[0]} 600w, ${d.webp[1]} ${d.w}w" sizes="(max-width: 760px) 92vw, 60vw"
        width="${d.w}" height="${d.h}" loading="lazy" decoding="async" alt="${d.label}">
    </picture>
    ${sealHtml(d.seal)}
  </div>`;

const clipHtml = (c: Clip) => `
  <div class="art art-clip" style="--ar:${c.w}/${c.h}">
    <video muted loop playsinline preload="none" poster="${c.poster}" width="${c.w}" height="${c.h}" aria-label="${c.label}">
      <source src="${c.webm}" type="video/webm">
      <source src="${c.mp4}" type="video/mp4">
    </video>
  </div>`;

const pct = (v: number, of: number) => `${+((v / of) * 100).toFixed(3)}%`;

function panelHtml(p: Panel) {
  const [x, y, w, h] = p.box;
  const media = p.clip ?? p.drawn!;
  const place = `left:${pct(x, PAGE_W)};top:${pct(y, PAGE_H)};width:${pct(w, PAGE_W)};height:${pct(h, PAGE_H)}`;
  const cut = p.cut.map(([px, py]) => `${pct(px - x, w)} ${pct(py - y, h)}`).join(",");
  const cap = `left:${pct(p.cap[0] - x, w)};top:${pct(p.cap[1] - y, h)}`;
  const [fx, fy] = p.focus ?? [0.5, 0.5];
  return `<figure class="panel${p.inset ? " panel-inset" : ""}" style="${place};--ar:${media.w}/${media.h}">
    <div class="panel-in" style="--cut:polygon(${cut});--fx:${fx};--fy:${fy}">${p.clip ? clipHtml(p.clip) : drawnHtml(p.drawn!)}</div>
    <figcaption style="${cap}">${p.caption}</figcaption>
  </figure>`;
}

export function mountScenes(root: HTMLElement) {
  root.insertAdjacentHTML(
    "beforeend",
    `<section class="sec scenes" aria-labelledby="scenes-title">
      <header class="sec-head">
        ${holo("遊")}
        <div>
          <p class="sec-kicker">遊 · asobi · spielen</p>
          <h2 id="scenes-title">Das bin ich</h2>
        </div>
      </header>
      <div class="scenes-page" style="--page-ar:${PAGE_W}/${PAGE_H}">${PANELS.map(panelHtml).join("")}</div>
    </section>`,
  );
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

// the clips loop only while on screen (and load only then); with calm motion
// they stay on their first frame and start on a click instead
function playClips(root: HTMLElement) {
  const clips = [...root.querySelectorAll<HTMLVideoElement>(".art-clip video")];
  if (calm) {
    for (const v of clips) v.controls = true;
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) v.play().catch(() => (v.controls = true)); // autoplay blocked: offer the button
      else v.pause();
    }
  }, { rootMargin: "100px" });
  for (const v of clips) io.observe(v);
}
