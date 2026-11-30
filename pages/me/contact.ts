// Section 6 "Contact": the calm end of the page, no motion on purpose. What I
// can build, mail, CV and GitHub are in index.html (the CV link follows the
// look via hero.ts); filled in here is the git log: this repo's real commits,
// read by vite.config.ts at build time → virtual:git-log.
import "./sections.css";
import commits from "virtual:git-log";

export function mountContact(root: HTMLElement) {
  root.querySelector(".gitlog ol")!.innerHTML = commits
    .map((c) => `<li><span class="gl-hash">${c.hash}</span><span class="gl-date">${c.when}</span><span class="gl-subject">${c.subject}</span></li>`)
    .join("");
}
