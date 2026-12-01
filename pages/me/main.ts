// The new kev.dev: a one-page scroll about me: hero, scenes, journey,
// projects, why, contact; plus tokens, smooth scroll and the footer. The
// sections and all their texts are static in index.html (with the ids the
// header links to); the modules below only add behaviour and fill in what
// is generated.
import { calm } from "./motion"; // first: sets html.force-motion before anything checks it
import "./base.css";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initLookSwitch } from "./look";
import { applyLang, initLangSwitch } from "./i18n";
import { initBars } from "./bars";
import { fillHolos } from "./holo";
import { mountHero } from "./hero";
import { mountScenes } from "./scenes";
import { mountJourney } from "./journey";
import { mountProjects } from "./projects";
import { mountGalleries } from "./gallery";
import { mountLightbox } from "./lightbox";
import { mountWhy } from "./why";
import { mountContact } from "./contact";
import { initKanjiCards } from "./kanji";
import { protectMedia } from "./protect";
import { useLenis } from "./scroll";

gsap.registerPlugin(ScrollTrigger);

// Lenis drives the scroll, ScrollTrigger listens to it (one clock: GSAP's ticker)
if (!calm) {
  // anchors: the header's links glide too (they stop below the header via
  // scroll-margin-top in base.css, which Lenis respects)
  const lenis = new Lenis({ anchors: true });
  useLenis(lenis); // for scrolls started from code (scroll.ts)
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

const page = document.getElementById("me")!;
fillHolos(page); // first: the hero animates its hologram
mountHero(page);
mountScenes(page);
mountJourney(page);
mountProjects(page);
mountGalleries(page);
mountLightbox(page);
mountWhy(page);
mountContact(page);
// the stored or browser language over the static German texts, generated ones included
applyLang();
initLangSwitch(document.querySelector(".me-lang"));
initLookSwitch(document.querySelector(".me-looks"));
initBars();
initKanjiCards(); // after everything that renders kanji (holograms, the seal)
protectMedia();
// blocks sit on plates over the moving background
document.documentElement.classList.add("plates");
// the shader background (and three.js with it, ~145 KB gzip) as its own chunk:
// it loads beside the page instead of in front of it, so the text and the
// hero hologram don't wait for it
if (!document.documentElement.classList.contains("mock")) import("./smoke").then((m) => m.mountSmoke());
