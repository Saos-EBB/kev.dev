// LAB: the contact page of /adhdLab as a 1:1 copy of /lessAdhd's contact
// section (markup from main.ts, behaviour from src/contact/contact.ts, styles
// from style.css — copied into contact-less.css, scoped to .ai-page--contact).
//
// Same parts, same timings (TIMINGS.contact), minus less's grid of lines: a short
// hold, headline and mail tumble in letter by letter in random order, the
// icons fan out, the GitHub graph fades in last, then every letter floats.
// A click on the headline (or empty space) shakes and shatters everything
// into the same physics (contact-physics.ts), with the raygun button showing
// up under the headline; scrolling back up brings it all home again.
//
// What differs, because the page here is an overlay that scrolls itself and
// fits one screen: no ScrollTrigger pin and no scrub. On less the timeline is
// scrubbed by scroll and then auto-scrolled at TIMING.autoScroll.secondsPerUnit;
// here it simply plays at that same speed once the page is open (mount).
// "Scrolling back up" is a wheel up / swipe down / upward scroll of the page.
import gsap from "gsap";
import { TIMINGS } from "../../../src/core/timings";
import { UI } from "../../../src/i18n/ui";
import { applyMouseForce, makeBody, stepPhysics, type PhysicsBody } from "../../../src/contact/contact-physics";
import { mountRaygunButton } from "../../../src/raygun/raygun";
import { mountGithubGraph } from "../../../src/contact/github-graph";
import "./contact-less.css";

const TIMING = TIMINGS.contact;
const LANDED_PROGRESS = 0.97;
const IDLE_PROGRESS = LANDED_PROGRESS - 0.005;
const MAIL = "kevin.schaberl.work@gmail.com";

// Verbatim the <section class="contact"> of main.ts. `contact--pending` keeps
// the headline and mail text transparent until mountContact has split it: the
// lab paints the page's text onto its glass before the page opens
// (pageImage), and the letters must not be on that picture — they fall in.
export function contactHtml(): string {
  return `
  <section class="contact contact--pending" id="contact">
    <div class="contact-inner">
      <h2 class="contact-headline">${UI.contactHeadline}</h2>
      <div class="contact-raygun" hidden></div>
      <a class="contact-mail" href="mailto:${MAIL}">${MAIL}</a>
      <ul class="contact-icons">
        <li>
          <a href="https://github.com/saos-ebb" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7a5.44 5.44 0 0 0-1.5-3.78 5.07 5.07 0 0 0-.09-3.77s-1.18-.35-3.91 1.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
            </svg>
          </a>
        </li>
        <li>
          <a href="mailto:${MAIL}" aria-label="${UI.email}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 5h18v14H3z" />
              <path d="m3 6 9 7 9-7" />
            </svg>
          </a>
        </li>
        <li>
          <a href="tel:+436764718807" aria-label="${UI.phone}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </a>
        </li>
      </ul>
      <a class="contact-graph" href="https://github.com/Saos-EBB" target="_blank" rel="noopener noreferrer"></a>
    </div>
  </section>`;
}

// As in contact.ts: one .letter (entrance) around one .letter-inner (idle
// float) per character, the element keeps the text as its aria-label.
function splitLetters(el: HTMLElement): { outer: HTMLElement[]; inner: HTMLElement[] } {
  const text = el.textContent ?? "";
  el.setAttribute("aria-label", text);
  el.textContent = "";
  const outer: HTMLElement[] = [];
  const inner: HTMLElement[] = [];
  for (const ch of Array.from(text)) {
    const span = document.createElement("span");
    span.className = "letter";
    span.setAttribute("aria-hidden", "true");
    const innerSpan = document.createElement("span");
    innerSpan.className = "letter-inner";
    innerSpan.textContent = ch === " " ? "\u00a0" : ch;
    span.appendChild(innerSpan);
    el.appendChild(span);
    outer.push(span);
    inner.push(innerSpan);
  }
  return { outer, inner };
}

export function mountContact(page: HTMLElement): { stop(): void } {
  const cleanups: (() => void)[] = [];
  const stop = () => {
    while (cleanups.length) cleanups.pop()!();
  };
  const section = page.querySelector<HTMLElement>(".contact");
  const headline = section?.querySelector<HTMLElement>(".contact-headline");
  const mail = section?.querySelector<HTMLElement>(".contact-mail");
  const icons = section ? Array.from(section.querySelectorAll<HTMLElement>(".contact-icons li")) : [];
  if (!section || !headline || !mail || icons.length === 0) {
    section?.classList.remove("contact--pending");
    return { stop };
  }

  // Grid hairlines one device pixel wide, as main.ts's syncGridLineWidth.
  const syncGridLine = () => {
    const dpr = window.devicePixelRatio || 1;
    section.style.setProperty("--grid-line", `${(dpr >= 2.25 ? 2 : 1) / dpr}px`);
  };
  syncGridLine();

  const graph = section.querySelector<HTMLAnchorElement>(".contact-graph");
  if (graph) void mountGithubGraph(graph);

  const raygunMount = section.querySelector<HTMLElement>(".contact-raygun");
  let raygun: ReturnType<typeof mountRaygunButton> | null = null;
  cleanups.push(() => raygun?.destroy());
  function revealRaygun() {
    if (!raygunMount) return;
    raygunMount.hidden = false;
    raygun ??= mountRaygunButton(raygunMount, { variant: "inline" });
  }
  function hideRaygun() {
    if (raygunMount) raygunMount.hidden = true;
  }

  const forceMotion = document.documentElement.classList.contains("force-motion");
  const reducedMotion = !forceMotion && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    section.classList.remove("contact--pending");
    return { stop };
  }

  // Grid lines, laid out as on less's desktop from the bento width on:
  // columns through the centre, rows phased as if a screen-high section ran
  // out right above.
  const bgGrid = section.querySelector<HTMLElement>(".contact-bg-grid");
  const hLines: HTMLElement[] = [];
  const vLines: HTMLElement[] = [];
  if (bgGrid) {
    const tileSize = parseFloat(getComputedStyle(section).getPropertyValue("--grid-cell")) || 48;
    const phase = (v: number) => ((v % tileSize) + tileSize) % tileSize;
    const layout = () => {
      syncGridLine();
      const w = section.clientWidth;
      const h = page.clientHeight;
      const px = phase(w / 2);
      const py = phase(-h);
      hLines.forEach((line, i) => {
        const y = py + i * tileSize;
        line.style.top = `${y}px`;
        line.style.display = y <= h ? "" : "none";
      });
      vLines.forEach((line, i) => {
        const x = px + i * tileSize;
        line.style.left = `${x}px`;
        line.style.display = x <= w ? "" : "none";
      });
    };
    const rows = Math.ceil(window.innerHeight / tileSize) + 1;
    const cols = Math.ceil(window.innerWidth / tileSize) + 1;
    for (let i = 0; i < rows; i++) {
      const line = document.createElement("div");
      line.className = "grid-line grid-line--h";
      line.style.transformOrigin = Math.random() < 0.5 ? "left" : "right";
      bgGrid.appendChild(line);
      hLines.push(line);
    }
    for (let i = 0; i < cols; i++) {
      const line = document.createElement("div");
      line.className = "grid-line grid-line--v";
      line.style.transformOrigin = Math.random() < 0.5 ? "top" : "bottom";
      bgGrid.appendChild(line);
      vLines.push(line);
    }
    layout();
    window.addEventListener("resize", layout, { passive: true });
    cleanups.push(() => window.removeEventListener("resize", layout));
  }

  const headlineLetters = splitLetters(headline);
  const mailLetters = splitLetters(mail);
  const outerLetters = headlineLetters.outer.concat(mailLetters.outer);
  const innerLetters = headlineLetters.inner.concat(mailLetters.inner);
  const iconLinks = icons.map((li) => li.querySelector<HTMLElement>("a")!);
  const physicsElements = innerLetters.concat(iconLinks);

  gsap.set(outerLetters, {
    opacity: 0,
    y: () => gsap.utils.random(-46, -26),
    x: () => gsap.utils.random(-6, 6),
    rotate: () => gsap.utils.random(-12, 12),
  });
  gsap.set(icons, { opacity: 0, y: -28, x: 0, rotate: 0 });
  if (graph) gsap.set(graph, { opacity: 0, y: -16 });
  // Split and hidden: the letters may take their colour again.
  section.classList.remove("contact--pending");

  const mid = (icons.length - 1) / 2;
  const tl = gsap.timeline({ paused: true });
  if (bgGrid) {
    tl.to(bgGrid, { y: TIMING.grid.travel, duration: TIMING.grid.duration, ease: TIMING.grid.ease })
      .to(hLines, { scaleX: 0, duration: TIMING.grid.duration, stagger: { each: TIMING.grid.staggerEach, from: "random" } }, "<")
      .to(vLines, { scaleY: 0, duration: TIMING.grid.duration, stagger: { each: TIMING.grid.staggerEach, from: "random" } }, "<");
  }
  // LAB: no grid here (Kevin: the lines are too much as an intro), so no
  // hold for it either: the letters start right away.
  tl.to({}, { duration: bgGrid ? Math.max(0, TIMING.hold - TIMING.grid.duration) : 0.15 })
    .to(headlineLetters.outer, {
      y: 0,
      x: 0,
      rotate: 0,
      opacity: 1,
      duration: TIMING.headline.duration,
      ease: TIMING.headline.ease,
      stagger: { each: TIMING.headline.staggerEach, from: "random" },
    })
    .to(
      mailLetters.outer,
      {
        y: 0,
        x: 0,
        rotate: 0,
        opacity: 1,
        duration: TIMING.mail.duration,
        ease: TIMING.mail.ease,
        stagger: { each: TIMING.mail.staggerEach, from: "random" },
      },
      `<${TIMING.mail.startOffset}`,
    )
    .to(
      icons,
      {
        y: 0,
        x: (i) => (i - mid) * 7,
        rotate: (i) => (i - mid) * 5,
        opacity: 1,
        duration: TIMING.icons.duration,
        ease: TIMING.icons.ease,
        stagger: TIMING.icons.stagger,
      },
      `-=${TIMING.icons.startOffset}`,
    );
  if (graph) {
    tl.to(graph, { opacity: 1, y: 0, duration: TIMING.graph.duration, ease: TIMING.graph.ease }, `-=${TIMING.graph.startOffset}`);
  }

  // Idle float on the inner spans once landed.
  let idleTweens: gsap.core.Tween[] | null = null;
  function startIdle() {
    if (idleTweens) return;
    const { minDuration, maxDuration, maxDelay, yAmplitude, rotateAmplitude } = TIMING.idle;
    idleTweens = innerLetters.map((letter) =>
      gsap.to(letter, {
        y: () => gsap.utils.random(-yAmplitude, yAmplitude),
        rotate: () => gsap.utils.random(-rotateAmplitude, rotateAmplitude),
        duration: () => gsap.utils.random(minDuration, maxDuration),
        delay: () => gsap.utils.random(0, maxDelay),
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      }),
    );
  }
  function stopIdle() {
    if (!idleTweens) return;
    idleTweens.forEach((tween) => tween.kill());
    idleTweens = null;
    gsap.set(innerLetters, { y: 0, rotate: 0 });
  }

  // Click-to-shatter, as contact.ts.
  let isBroken = false;
  let isReturning = false;
  let shakeCount = 0;
  let shakeRafId: number | null = null;
  let physicsRafId: number | null = null;
  let physicsBodies: PhysicsBody[] = [];
  let mouseX = 0;
  let mouseY = 0;
  let prevMouseX = 0;
  let prevMouseY = 0;
  let returnTween: gsap.core.Tween | null = null;

  function handleMouseMove(e: MouseEvent) {
    mouseX = e.clientX;
    mouseY = e.clientY;
  }
  function shakeStep() {
    const intensity = Math.min(shakeCount * 3.5, TIMING.shake.maxIntensity);
    gsap.set(physicsElements, {
      x: () => (Math.random() - 0.5) * 2 * intensity,
      y: () => (Math.random() - 0.5) * intensity * 0.5,
      rotation: () => (Math.random() - 0.5) * intensity * 0.6,
    });
    shakeRafId = requestAnimationFrame(shakeStep);
  }
  function startShake() {
    if (shakeRafId === null) shakeRafId = requestAnimationFrame(shakeStep);
  }
  function stopShake() {
    if (shakeRafId === null) return;
    cancelAnimationFrame(shakeRafId);
    shakeRafId = null;
  }
  function teardownPhysics() {
    if (physicsRafId !== null) {
      cancelAnimationFrame(physicsRafId);
      physicsRafId = null;
    }
    window.removeEventListener("mousemove", handleMouseMove);
  }

  function startBreak() {
    stopShake();
    stopIdle();
    isBroken = true;
    revealRaygun();
    const floorY = window.innerHeight - TIMING.break.floorPad;
    physicsBodies = physicsElements.map((el) => makeBody(el, floorY, window.innerWidth));
    for (const body of physicsBodies) {
      body.vx = (Math.random() - 0.5) * 6;
      body.vy = 2 + Math.random() * 4;
      body.angularVelocity = (Math.random() - 0.5) * 10;
    }
    prevMouseX = mouseX;
    prevMouseY = mouseY;
    window.addEventListener("mousemove", handleMouseMove);
    const loop = () => {
      stepPhysics(physicsBodies, TIMING.break);
      applyMouseForce(physicsBodies, mouseX, mouseY, mouseX - prevMouseX, mouseY - prevMouseY, TIMING.break.mouseRadius);
      prevMouseX = mouseX;
      prevMouseY = mouseY;
      for (const body of physicsBodies) gsap.set(body.el, { x: body.ox, y: body.oy, rotation: body.rotation });
      physicsRafId = requestAnimationFrame(loop);
    };
    physicsRafId = requestAnimationFrame(loop);
  }

  function returnHome() {
    if (!isBroken || isReturning) return;
    isReturning = true;
    teardownPhysics();
    raygun?.close(TIMING.break.returnDuration * 1000);
    returnTween = gsap.to(physicsElements, {
      x: 0,
      y: 0,
      rotation: 0,
      duration: TIMING.break.returnDuration,
      ease: TIMING.break.returnEase,
      onComplete: () => {
        returnTween = null;
        isBroken = false;
        isReturning = false;
        hideRaygun();
        if (tl.progress() >= IDLE_PROGRESS) startIdle();
      },
    });
  }

  function isBreakTarget(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return true;
    return !target.closest(".contact-mail, .contact-icons a, .contact-graph, .contact-raygun");
  }
  function handleContactClick(e: MouseEvent) {
    if (isBroken || isReturning) return;
    if (!isBreakTarget(e.target)) return;
    // On less the visitor scrolls through the fall; here it plays by itself,
    // so an early click doesn't wait: it lands everything, then breaks.
    if (tl.progress() < IDLE_PROGRESS) tl.progress(1);
    shakeCount++;
    startShake();
    if (shakeCount >= TIMING.shake.limit) {
      stopShake();
      gsap.set(physicsElements, { x: 0, y: 0, rotation: 0 });
      shakeCount = 0;
      startBreak();
    }
  }
  section.addEventListener("click", handleContactClick);
  // The skull's stage behind the page grabs every pointer that isn't on a
  // link or button (setPointerCapture), and the click then lands on the stage.
  const keepPointer = (e: PointerEvent) => e.stopPropagation();
  section.addEventListener("pointerdown", keepPointer);

  // "Scrolling back up" on less (progress going down) sends the pieces home.
  // Here the page rarely scrolls at all, so the intent counts: a wheel up, a
  // swipe down, or the page itself scrolling up.
  let lastTop = page.scrollTop;
  let touchY: number | null = null;
  const onWheel = (e: WheelEvent) => {
    if (e.deltaY < 0) returnHome();
  };
  const onScroll = () => {
    if (page.scrollTop < lastTop) returnHome();
    lastTop = page.scrollTop;
  };
  const onTouchStart = (e: TouchEvent) => {
    touchY = e.touches[0]?.clientY ?? null;
  };
  const onTouchMove = (e: TouchEvent) => {
    const y = e.touches[0]?.clientY;
    if (touchY !== null && y !== undefined && y - touchY > 30) returnHome();
  };
  page.addEventListener("wheel", onWheel, { passive: true });
  page.addEventListener("scroll", onScroll, { passive: true });
  page.addEventListener("touchstart", onTouchStart, { passive: true });
  page.addEventListener("touchmove", onTouchMove, { passive: true });

  // Played at less's auto-scroll speed: one timeline unit per second.
  tl.timeScale(1 / TIMING.autoScroll.secondsPerUnit);
  tl.eventCallback("onUpdate", () => {
    if (!isBroken && tl.progress() >= IDLE_PROGRESS) startIdle();
  });
  tl.play(0);

  cleanups.push(() => {
    section.removeEventListener("click", handleContactClick);
    section.removeEventListener("pointerdown", keepPointer);
    page.removeEventListener("wheel", onWheel);
    page.removeEventListener("scroll", onScroll);
    page.removeEventListener("touchstart", onTouchStart);
    page.removeEventListener("touchmove", onTouchMove);
    stopShake();
    teardownPhysics();
    returnTween?.kill();
    stopIdle();
    tl.kill();
    gsap.killTweensOf([...outerLetters, ...innerLetters, ...iconLinks, ...icons, ...hLines, ...vLines]);
    if (bgGrid) gsap.killTweensOf(bgGrid);
    if (graph) gsap.killTweensOf(graph);
  });
  return { stop };
}
