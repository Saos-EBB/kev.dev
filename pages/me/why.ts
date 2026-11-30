// Section 5 "Warum ich baue": my draft from the handoff, word for word
// (markup in index.html). Here only the entrance.
import "./sections.css";
import gsap from "gsap";
import { calm } from "./motion";

export function mountWhy(root: HTMLElement) {
  if (calm) return;
  // one sentence at a time, each one slams in bigger than the last fades
  gsap.utils.toArray<HTMLElement>(root.querySelectorAll(".why-line")).forEach((el) =>
    gsap.from(el, { y: 60, opacity: 0, scale: 0.96, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 82%" } }),
  );
}
