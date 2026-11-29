// Section 3 "Journey": from the first Hello World to today. Every point: what,
// when, why, max. three sentences. Wording is mine from about-content.ts and
// projects-data.ts; what's missing stays a [KEVIN: …] placeholder.
// The thread: I learn, I build to understand, I build because I love it.
import "./sections.css";
import gsap from "gsap";
import { holo } from "./holo";

type Step = { when: string; what: string; why: string };

const STEPS: Step[] = [
  {
    when: "Okt 2025",
    what: "Full-Stack-Bootcamp bei Talent Hub – IT Ibis Acam in Linz, die Basics von Hand: Java, OOP, SQL, Datenstrukturen.",
    why: "[KEVIN: Wann war dein erstes Hello World in Java, und warum hast du angefangen?]",
  },
  {
    when: "[KEVIN: wann]",
    what: "Ein Passwort-Cracker, eine Tamagotchi-App und ein Unity-Spiel, das ich nach zwei Wochen verworfen habe.",
    why: "[KEVIN: warum]",
  },
  {
    when: "Apr – Jun 2026",
    what: "YourBrand, mein Abschlussprojekt: ein modulares White-Label-SaaS, ca. 450 h. Am Anfang stand ein „Das schaffst du nicht“.",
    why: "Wollte lernen, wie man Software modular baut und ein echtes Produkt mit Businesslogik auf die Beine stellt.",
  },
  {
    when: "Jun 2026",
    what: "Zertifikat Junior Developer.",
    why: "[KEVIN: was hat es dir bedeutet]",
  },
  {
    when: "Jul 2026",
    what: "Der Lasttest für YourBrand, erst als Bash-Skript, dann als eigener Lastgenerator in C++.",
    why: "Wissen statt raten, wie viel YourBrand aushält — und dabei lernen, wo ein Backend unter Last wirklich einknickt.",
  },
  {
    when: "Sep 2026",
    what: "kev.dev, der sechste Anlauf auf eine eigene Seite. Dazu der Oskalizer für meinen Sohn.",
    why: "Ein Portfolio, das man erlebt statt liest — und in dem jedes Element einen Grund hat.",
  },
  {
    when: "heute",
    what: "[KEVIN: woran arbeitest du gerade]",
    why: "[KEVIN: warum]",
  },
];

export function mountJourney(root: HTMLElement) {
  root.insertAdjacentHTML(
    "beforeend",
    `<section class="sec journey" aria-labelledby="journey-title">
      <header class="sec-head">
        ${holo("道")}
        <div>
          <p class="sec-kicker">道 · michi · der Weg</p>
          <h2 id="journey-title">Journey</h2>
          <p class="sec-lead">Ich lerne. Ich baue, um zu verstehen. Ich baue, weil ich es liebe.</p>
        </div>
      </header>
      <ol class="journey-line">
        ${STEPS.map(
          (s) => `<li class="journey-step">
            <span class="journey-when">${s.when}</span>
            <p class="journey-what">${s.what}</p>
            <p class="journey-why"><b>warum</b> ${s.why}</p>
          </li>`,
        ).join("")}
      </ol>
    </section>`,
  );
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const line = root.querySelector<HTMLElement>(".journey-line")!;
  // the line draws itself down while you scroll; every step pops in as it's reached
  gsap.fromTo(line, { "--progress": 0 }, { "--progress": 1, ease: "none", scrollTrigger: { trigger: line, start: "top 70%", end: "bottom 70%", scrub: true } });
  gsap.utils.toArray<HTMLElement>(".journey-step").forEach((el) =>
    gsap.from(el, { x: -40, opacity: 0, duration: 0.5, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 80%" } }),
  );
}
