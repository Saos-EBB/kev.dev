// Section 3 "Journey": from the first Hello World to today. Every point: what,
// when, why, max. three sentences (markup in index.html). Wording is mine from
// about-content.ts and projects-data.ts; what's missing stays a [KEVIN: …]
// placeholder. The thread: I learn, I build to understand, I build because I love it.
import "./sections.css";
import gsap from "gsap";
import { calm } from "./motion";

export function mountJourney(root: HTMLElement) {
  if (calm) return;
  const line = root.querySelector<HTMLElement>(".journey-line")!;
  // the line draws itself down while you scroll; every step pops in as it's reached
  gsap.fromTo(line, { "--progress": 0 }, { "--progress": 1, ease: "none", scrollTrigger: { trigger: line, start: "top 70%", end: "bottom 70%", scrub: true } });
  gsap.utils.toArray<HTMLElement>(root.querySelectorAll(".journey-step")).forEach((el) =>
    gsap.from(el, { x: -40, opacity: 0, duration: 0.5, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 80%" } }),
  );
}
