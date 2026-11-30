// Section 3 "Journey": from the first Hello World to today. Every point: what,
// when, why, max. three sentences (markup in index.html). Wording is mine from
// about-content.ts and projects-data.ts; what's missing stays a [KEVIN: …]
// placeholder. The thread: I learn, I build to understand, I build because I love it.
// Each point is a manga panel that slides in when it's reached (sections.css).
import "./sections.css";
import { reveal } from "./reveal";

export function mountJourney(root: HTMLElement) {
  reveal(root.querySelectorAll(".journey-step"));
}
