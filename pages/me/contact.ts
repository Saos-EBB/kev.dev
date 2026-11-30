// Section 6 "Contact": the git history of this repo as the backdrop (real
// commits, read by vite.config.ts at build time → virtual:git-log), mail and
// CV in front, bold. Mail, CV and GitHub are in index.html; the log is filled in here.
import "./sections.css";
import gsap from "gsap";
import commits from "virtual:git-log";
import { calm } from "./motion";

const CV = (look: string) => `/cv/lebenslauf-kevin-schaberl-${look === "paper" ? "light" : "dark"}.pdf`;
const date = (iso: string) => new Date(iso).toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" });

export function mountContact(root: HTMLElement) {
  root.querySelector(".gitlog ol")!.innerHTML = commits
    .map(
      (c, i) => `<li${i === 0 ? ' class="head"' : ""}>
        <span class="gl-hash">${c.hash}</span>${i === 0 ? ' <span class="gl-ref">(HEAD)</span>' : ""}
        <span class="gl-subject">${c.subject}</span>
        <span class="gl-date">${date(c.date)}</span>
      </li>`,
    )
    .join("");
  const cv = root.querySelector<HTMLAnchorElement>(".contact-cv")!;
  const setCv = () => (cv.href = CV(document.documentElement.dataset.look ?? "gift"));
  setCv();
  new MutationObserver(setCv).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-look"],
  });
  if (calm) return;
  // the log types itself out, line by line
  gsap.from(".gitlog li", { opacity: 0, x: -12, stagger: 0.06, duration: 0.25, scrollTrigger: { trigger: ".gitlog", start: "top 80%" } });
}
