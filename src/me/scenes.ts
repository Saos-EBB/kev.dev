// Section 2 "Das bin ich": scenes, hardly any text, laid out as a manga page.
// Each panel is a photo through tools/stylize.sh (two masks, colored by the
// look); missing material shows as a [KEVIN: …] placeholder. My son is never
// recognizable: seen from the side, or his face erased in the files and the
// 息子 seal on top (tools/assets.sh).
import "./sections.css";
import "./scenes.css";
import gsap from "gsap";
import { holo } from "./holo";
import wurfInk from "../../assets/styled/sohn-wurf-ink.webp";
import wurfTone from "../../assets/styled/sohn-wurf-tone.webp";
// drawn by an image model from my photo (his face sent as a blank square, tools/assets.sh)
import drawnTone from "../../assets/styled/selfie-hund-tone.webp";
import drawnAvifS from "../../assets/styled/selfie-hund-600.avif";
import drawnAvifL from "../../assets/styled/selfie-hund-1086.avif";
import drawnWebpS from "../../assets/styled/selfie-hund-600.webp";
import drawnWebpL from "../../assets/styled/selfie-hund-1086.webp";

type Seal = { x: number; y: number; size: number };
// filter output: two masks colored by the look
type Art = { ink: string; tone: string; w: number; h: number; label: string; seal?: Seal };
// a finished drawing: grayscale, multiplied onto paper + an accent wash
type Drawn = { avif: [string, string]; webp: [string, string]; tone: string; w: number; h: number; label: string; seal?: Seal };
type Panel = { caption: string; span: number; art?: Art; drawn?: Drawn; todo?: string };

const PANELS: Panel[] = [
  { caption: "Skate-Trick", span: 4, todo: "Skate-Video (wird zur Bildsequenz beim Scrollen)" },
  { caption: "beim Zocken", span: 2, todo: "Foto beim Zocken" },
  {
    caption: "mit meinem Sohn und dem Hund",
    span: 4,
    drawn: {
      avif: [drawnAvifS, drawnAvifL], webp: [drawnWebpS, drawnWebpL], tone: drawnTone, w: 1086, h: 1448,
      label: "Ich mit rausgestreckter Zunge, mein Hund und mein Sohn, gezeichnet",
      seal: { x: 71, y: 36, size: 47 }, // over the blank square where his face was
    },
  },
  { caption: "Spielen", span: 2, art: { ink: wurfInk, tone: wurfTone, w: 800, h: 2100, label: "Ich werfe meinen Sohn in die Luft" } },
  { caption: "Kochen: Fleisch im Teig (Lasagne, Dim Sum, Gyoza, Schnitzel)", span: 6, todo: "Foto beim Kochen" },
];

const sealHtml = (s?: Seal) =>
  s ? `<div class="art-seal" style="left:${s.x}%;top:${s.y}%;width:${s.size}%" aria-hidden="true"><span lang="ja">息子</span></div>` : "";

const drawnHtml = (d: Drawn) => `
  <div class="art art-drawn" style="aspect-ratio:${d.w}/${d.h};--m:url(${d.tone})">
    <picture>
      <source type="image/avif" srcset="${d.avif[0]} 600w, ${d.avif[1]} ${d.w}w" sizes="(max-width: 760px) 92vw, 60vw">
      <img src="${d.webp[1]}" srcset="${d.webp[0]} 600w, ${d.webp[1]} ${d.w}w" sizes="(max-width: 760px) 92vw, 60vw"
        width="${d.w}" height="${d.h}" loading="lazy" decoding="async" alt="${d.label}">
    </picture>
    ${sealHtml(d.seal)}
  </div>`;

const artHtml = (a: Art) => `
  <div class="art" role="img" aria-label="${a.label}" style="aspect-ratio:${a.w}/${a.h}">
    <div class="art-tone" style="--m:url(${a.tone})"></div>
    <div class="art-ink" style="--m:url(${a.ink})"></div>
    ${sealHtml(a.seal)}
  </div>`;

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
      <div class="scenes-page">
        ${PANELS.map(
          (p) => `<figure class="panel${p.art || p.drawn ? "" : " panel-todo"}" style="--span:${p.span}">
            ${p.drawn ? drawnHtml(p.drawn) : p.art ? artHtml(p.art) : `<div class="panel-placeholder">[KEVIN: ${p.todo}]</div>`}
            <figcaption>${p.caption}</figcaption>
          </figure>`,
        ).join("")}
      </div>
    </section>`,
  );
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // panels slam in one after another, like turning to the page
  gsap.utils.toArray<HTMLElement>(".scenes .panel").forEach((el, i) => {
    gsap.from(el, {
      y: 80, rotate: i % 2 ? 3 : -3, opacity: 0, duration: 0.6, ease: "back.out(1.6)",
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });
}
