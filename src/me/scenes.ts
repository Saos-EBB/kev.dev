// Section 2 "Das bin ich": scenes, hardly any text, laid out as a manga page.
// Each panel is a photo through tools/stylize.sh (two masks, colored by the
// look); missing material shows as a [KEVIN: …] placeholder. My son is never
// recognizable: seen from the side, or his face erased in the files and the
// 息子 seal on top (tools/assets.sh).
import "./scenes.css";
import gsap from "gsap";
import { holo } from "./holo";
import wurfInk from "../../assets/styled/sohn-wurf-ink.webp";
import wurfTone from "../../assets/styled/sohn-wurf-tone.webp";
import selfieInk from "../../assets/styled/sohn-selfie-ink.webp";
import selfieTone from "../../assets/styled/sohn-selfie-tone.webp";
import hundInk from "../../assets/styled/hund-ink.webp";
import hundTone from "../../assets/styled/hund-tone.webp";

type Art = { ink: string; tone: string; w: number; h: number; label: string; seal?: { x: number; y: number; size: number } };
type Panel = { caption: string; span: number; art?: Art; todo?: string };

const PANELS: Panel[] = [
  { caption: "Skate-Trick", span: 4, todo: "Skate-Video (wird zur Bildsequenz beim Scrollen)" },
  { caption: "beim Zocken", span: 2, todo: "Foto beim Zocken" },
  { caption: "mein Hund", span: 3, art: { ink: hundInk, tone: hundTone, w: 1400, h: 1050, label: "Mein Hund, eingekuschelt" } },
  {
    caption: "mit meinem Sohn",
    span: 3,
    // seal in % of the picture: centered on the erased rectangle (COVER in tools/assets.sh), a bit bigger
    art: { ink: selfieInk, tone: selfieTone, w: 1200, h: 1600, label: "Ich und mein Sohn, Zunge raus", seal: { x: 66, y: 38.5, size: 48 } },
  },
  { caption: "Spielen", span: 2, art: { ink: wurfInk, tone: wurfTone, w: 800, h: 2100, label: "Ich werfe meinen Sohn in die Luft" } },
  { caption: "Kochen: Fleisch im Teig (Lasagne, Dim Sum, Gyoza, Schnitzel)", span: 4, todo: "Foto beim Kochen" },
];

const artHtml = (a: Art) => `
  <div class="art" role="img" aria-label="${a.label}" style="aspect-ratio:${a.w}/${a.h}">
    <div class="art-tone" style="--m:url(${a.tone})"></div>
    <div class="art-ink" style="--m:url(${a.ink})"></div>
    ${a.seal ? `<div class="art-seal" style="left:${a.seal.x}%;top:${a.seal.y}%;width:${a.seal.size}%" aria-hidden="true"><span lang="ja">息子</span></div>` : ""}
  </div>`;

export function mountScenes(root: HTMLElement) {
  root.insertAdjacentHTML(
    "beforeend",
    `<section class="scenes" aria-labelledby="scenes-title">
      <header class="scenes-head">
        ${holo("遊")}
        <div>
          <p class="scenes-kicker">遊 · asobi · spielen</p>
          <h2 id="scenes-title">Das bin ich</h2>
        </div>
      </header>
      <div class="scenes-page">
        ${PANELS.map(
          (p) => `<figure class="panel${p.art ? "" : " panel-todo"}" style="--span:${p.span}">
            ${p.art ? artHtml(p.art) : `<div class="panel-placeholder">[KEVIN: ${p.todo}]</div>`}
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
