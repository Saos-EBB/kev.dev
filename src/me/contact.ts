// Section 6 "Contact": the git history of this repo as the backdrop (real
// commits, read by vite.config.ts at build time → virtual:git-log), mail and
// CV in front, bold.
import "./sections.css";
import gsap from "gsap";
import { holo } from "./holo";
import commits from "virtual:git-log";

const MAIL = "kevin.schaberl.work@gmail.com";
const CV = (look: string) => `/cv/lebenslauf-kevin-schaberl-${look === "paper" ? "light" : "dark"}.pdf`;
const date = (iso: string) => new Date(iso).toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" });

export function mountContact(root: HTMLElement) {
  const look = document.documentElement.dataset.look ?? "gift";
  root.insertAdjacentHTML(
    "beforeend",
    `<section class="sec contact" aria-labelledby="contact-title">
      <header class="sec-head">
        ${holo("話")}
        <div>
          <p class="sec-kicker">話 · hanasu · sprechen</p>
          <h2 id="contact-title">Contact</h2>
        </div>
      </header>
      <div class="contact-grid">
        <div class="contact-actions">
          <a class="contact-mail" href="mailto:${MAIL}">${MAIL.replace("@", "<wbr>@")}</a>
          <a class="hero-cv contact-cv" href="${CV(look)}" target="_blank" rel="noopener">Lebenslauf (PDF)</a>
          <a class="contact-gh" href="https://github.com/Saos-EBB" target="_blank" rel="noopener">github.com/Saos-EBB ↗</a>
        </div>
        <div class="gitlog" aria-label="Die letzten Commits dieser Seite">
          <p class="gitlog-cmd">$ git log --oneline</p>
          <ol>
            ${commits
              .map(
                (c, i) => `<li${i === 0 ? ' class="head"' : ""}>
                  <span class="gl-hash">${c.hash}</span>${i === 0 ? ' <span class="gl-ref">(HEAD)</span>' : ""}
                  <span class="gl-subject">${c.subject}</span>
                  <span class="gl-date">${date(c.date)}</span>
                </li>`,
              )
              .join("")}
          </ol>
        </div>
      </div>
    </section>`,
  );
  const cv = root.querySelector<HTMLAnchorElement>(".contact-cv")!;
  new MutationObserver(() => (cv.href = CV(document.documentElement.dataset.look ?? "gift"))).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-look"],
  });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // the log types itself out, line by line
  gsap.from(".gitlog li", { opacity: 0, x: -12, stagger: 0.06, duration: 0.25, scrollTrigger: { trigger: ".gitlog", start: "top 80%" } });
}
