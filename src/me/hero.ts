// Section 1: me, bold. Name and role on one side; on the other a manga panel
// (my photo through tools/stylize.sh) with the kanji 我 ("I") hovering in
// front of it as a hologram, pure CSS 3D (hero.css). Scrolling tilts the
// hologram further and lets the panel fall behind.
import "./hero.css";
import gsap from "gsap";

const CV = (look: string) => `/cv/lebenslauf-kevin-schaberl-${look === "sumi" ? "light" : "dark"}.pdf`;

export function mountHero(root: HTMLElement) {
  const look = document.documentElement.dataset.look ?? "sumi";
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
        <div class="hero-panel" role="img" aria-label="Ich, als Manga-Zeichnung">
          <div class="hero-lines" aria-hidden="true"></div>
          <div class="hero-tone"></div>
          <div class="hero-ink"></div>
        </div>
        <div class="holo" aria-hidden="true">
          <div class="holo-tilt">
            <span class="holo-glyph" data-k="我">我</span>
          </div>
        </div>
      </div>
      <p class="hero-scroll" aria-hidden="true">scroll ↓</p>
    </section>`,
  );
  const hero = root.querySelector<HTMLElement>(".hero")!;

  // the CV matches the colorway (light PDF on paper, dark PDF on the dark looks)
  const cv = hero.querySelector<HTMLAnchorElement>(".hero-cv")!;
  new MutationObserver(() => (cv.href = CV(document.documentElement.dataset.look ?? "sumi"))).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-look"],
  });

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // leaving the hero: hologram turns away and rises, the panel sinks back
  const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  tl.to(hero.querySelector(".holo"), { rotateY: 40, rotateX: 18, y: -120, ease: "none" }, 0)
    .to(hero.querySelector(".hero-panel"), { y: 80, scale: 0.94, ease: "none" }, 0)
    .to(hero.querySelector(".hero-text"), { y: -60, opacity: 0, ease: "none" }, 0);
}
