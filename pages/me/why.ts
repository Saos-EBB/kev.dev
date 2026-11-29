// Section 5 "Warum ich baue": my draft from the handoff, word for word.
import "./sections.css";
import gsap from "gsap";
import { holo } from "./holo";

const LINES = [
  "Ich liebe es, wenn Entscheidungen aufeinander aufbauen und trotzdem zusammenpassen müssen.",
  "Ich kämpfe mich in Themen rein, von denen ich gestern noch keinen Plan hatte.",
  "Und ich hole 100 ms raus, obwohl's keiner merkt, oder breche nach einer Pause mein eigenes System und mache es besser.",
];

export function mountWhy(root: HTMLElement) {
  root.insertAdjacentHTML(
    "beforeend",
    `<section class="sec why" aria-labelledby="why-title">
      <header class="sec-head">
        ${holo("学")}
        <div>
          <p class="sec-kicker">学 · manabu · lernen</p>
          <h2 id="why-title">Warum ich baue</h2>
        </div>
      </header>
      <div class="why-lines">${LINES.map((l) => `<p class="why-line">${l}</p>`).join("")}</div>
    </section>`,
  );
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // one sentence at a time, each one slams in bigger than the last fades
  gsap.utils.toArray<HTMLElement>(".why-line").forEach((el) =>
    gsap.from(el, { y: 60, opacity: 0, scale: 0.96, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 82%" } }),
  );
}
