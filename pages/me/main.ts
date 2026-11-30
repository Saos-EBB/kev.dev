// The new kev.dev: a one-page scroll about me. Sections arrive step by step
// (see the handoff): hero, scenes, journey, projects, why, contact; plus
// tokens, smooth scroll and the footer.
import { calm } from "./motion"; // first: sets html.force-motion before anything checks it
import "./base.css";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initLookSwitch } from "./look";
import { initBars } from "./bars";
import { mountHero } from "./hero";
import { mountScenes } from "./scenes";
import { mountJourney } from "./journey";
import { mountProjects } from "./projects";
import { mountWhy } from "./why";
import { mountContact } from "./contact";
import { mountSmoke } from "./smoke";

gsap.registerPlugin(ScrollTrigger);

// Lenis drives the scroll, ScrollTrigger listens to it (one clock: GSAP's ticker)
if (!calm) {
  // anchors: the header's links glide too (they stop below the header via
  // scroll-margin-top in base.css, which Lenis respects)
  const lenis = new Lenis({ anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

const page = document.getElementById("me")!;
mountHero(page);
mountScenes(page);
mountJourney(page);
mountProjects(page);
mountWhy(page);
mountContact(page);
// anchors for the header's links
const ids: [string, string][] = [[".hero", "top"], [".scenes", "ich"], [".journey", "weg"], [".projects", "projekte"], [".why", "warum"], [".contact", "kontakt"]];
for (const [sel, id] of ids) { const el = page.querySelector(sel); if (el) el.id = id; }
initLookSwitch(document.querySelector(".me-looks"));
initBars();
// blocks sit on plates over the moving background
document.documentElement.classList.add("plates");
if (!document.documentElement.classList.contains("mock")) mountSmoke();
