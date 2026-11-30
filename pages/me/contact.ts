// Section 6 "Contact": the calm end of the page, no motion on purpose. What I
// can build, mail, CV and GitHub are in index.html; filled in here are the
// git log (this repo's real commits, read by vite.config.ts at build time →
// virtual:git-log) and the CV link that follows the look.
import "./sections.css";
import commits from "virtual:git-log";

const CV = (look: string) => `/cv/lebenslauf-kevin-schaberl-${look === "paper" ? "light" : "dark"}.pdf`;

export function mountContact(root: HTMLElement) {
  root.querySelector(".gitlog ol")!.innerHTML = commits
    .map((c) => `<li><span class="gl-hash">${c.hash}</span><span class="gl-date">${c.when}</span><span class="gl-subject">${c.subject}</span></li>`)
    .join("");
  const cv = root.querySelector<HTMLAnchorElement>(".contact-cv")!;
  const setCv = () => (cv.href = CV(document.documentElement.dataset.look ?? "gift"));
  setCv();
  new MutationObserver(setCv).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-look"],
  });
}
