// The new kev.dev: a one-page scroll about me. Sections arrive step by step
// (hero next); for now the skeleton: tokens, smooth scroll, footer.
import "./base.css";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initLookSwitch } from "./look";

gsap.registerPlugin(ScrollTrigger);

// Lenis drives the scroll, ScrollTrigger listens to it (one clock: GSAP's ticker)
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const lenis = new Lenis();
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

initLookSwitch(document.querySelector(".me-looks"));
