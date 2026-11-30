// Section 1: me, bold. Name, role and CV on one side; on the other the kanji
// 我 ("I") as a big extruded hologram, pure CSS 3D (holo.css). It leans
// gently toward the pointer; scrolling turns it away.
import "./hero.css";
import gsap from "gsap";
import { holo } from "./holo";
import { calm } from "./motion";

const CV = (look: string) => `/cv/lebenslauf-kevin-schaberl-${look === "paper" ? "light" : "dark"}.pdf`;

export function mountHero(root: HTMLElement) {
  const look = document.documentElement.dataset.look ?? "gift";
  root.insertAdjacentHTML(
    "beforeend",
    `<section class="hero" aria-label="Kevin Schaberl">
      <div class="hero-text">
        <p class="hero-kicker">我 · ware · ich</p>
        <h1 class="hero-name">Kevin<br><span>Schaberl</span></h1>
        <p class="hero-role">Junior Software Developer<br>Raum Linz · remote im DACH-Raum</p>
        <a class="hero-cv" href="${CV(look)}" target="_blank" rel="noopener">Lebenslauf (PDF)</a>
      </div>
      <div class="hero-art">
        ${holo("我", 14)}
      </div>
      <p class="hero-scroll" aria-hidden="true">scroll ↓</p>
    </section>`,
  );
  const hero = root.querySelector<HTMLElement>(".hero")!;

  // the CV matches the colorway (light PDF on paper, dark PDF on the dark looks)
  const cv = hero.querySelector<HTMLAnchorElement>(".hero-cv")!;
  new MutationObserver(() => (cv.href = CV(document.documentElement.dataset.look ?? "gift"))).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-look"],
  });

  if (calm) return;
  // lean toward the pointer, slow and eased (only with a real pointer)
  if (matchMedia("(hover: hover)").matches) {
    const look = hero.querySelector(".holo-look")!;
    const ry = gsap.quickTo(look, "rotationY", { duration: 1.6, ease: "power3.out" });
    const rx = gsap.quickTo(look, "rotationX", { duration: 1.6, ease: "power3.out" });
    addEventListener("pointermove", (e) => {
      ry((e.clientX / innerWidth - 0.5) * 22);
      rx((e.clientY / innerHeight - 0.5) * -14);
    }, { passive: true });
  }
  // leaving the hero: hologram turns away and rises, the panel sinks back
  const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  tl.to(hero.querySelector(".holo"), { rotateY: 40, rotateX: 18, y: -120, ease: "none" }, 0)
    .to(hero.querySelector(".hero-text"), { y: -60, opacity: 0, ease: "none" }, 0);
}
