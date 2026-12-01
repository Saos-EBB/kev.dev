// The page background: one fullscreen shader on its own canvas, rendered at
// reduced resolution. Each look picks a scene through its tokens
// (--bg-scene in tokens.css) and colors it with --bg, --bg-a … --bg-f and
// --text; switching the colorway switches the scene. It only flows, slowly;
// scrolling never moves it.
//   smoke    the smoke of the first /tryout: two inks curling in from the
//            screen edges (domain-warped noise cut into hard bands, contour
//            lines, an inked outer edge). gift, paper.
//   waves    after the moodboard's wave prints: cloud banks in hard bands
//            (orange, dusk red, magenta, night), a big pale sun cut by cloud
//            stripes behind the hero kanji. The breakers in front are SVG
//            (hokusai.ts), shown only while this scene is on. welle.
//   eclipse  after the moodboard's crimson print: muted maroon, engraved
//            hatching and rays, a black sun as an occult seal (an inverted
//            pentagram, rings of sigils turning slowly, a fainter sigil
//            circle outside) with a thin bright rim behind the hero kanji. blood.
// Both suns sit behind the hero kanji at the start of the page (focus).
import { calm } from "./motion";
import { mountHokusai } from "./hokusai";
import { createSmoke, linearRgb, type Look, type SmokeMsg } from "./smoke-gl";

// the shader itself, and the loop that draws it: smoke-gl.ts
const SCENES: Record<string, number> = { smoke: 0, waves: 1, eclipse: 2 };

export function mountSmoke() {
  const host = document.createElement("div");
  host.className = "smoke-bg";
  host.setAttribute("aria-hidden", "true");
  let canvas = document.createElement("canvas");

  // the loop runs in a worker where the browser can hand it the canvas
  // (OffscreenCanvas), else here on the page. A worker without WebGL2 on
  // its canvas (Safari 16.4-16.x), or one that fails, falls back to the page
  // with a new canvas.
  const last = new Map<SmokeMsg["type"], SmokeMsg>(); // replayed on that fallback
  let deliver: ((m: SmokeMsg) => void) | null = null;
  const send = (m: SmokeMsg) => { last.set(m.type, m); deliver?.(m); };
  const onPage = (c: HTMLCanvasElement) => {
    const loop = createSmoke(c, requestAnimationFrame, calm);
    if (!loop) return false;
    deliver = (m) => {
      if (m.type === "size") loop.size(m.w, m.h);
      else if (m.type === "look") loop.look(m.look);
      else if (m.type === "focus") loop.focus(m.focus);
      else if (m.type === "visible") loop.visible(m.on);
    };
    return true;
  };
  if ("transferControlToOffscreen" in canvas && typeof Worker !== "undefined") {
    const off = canvas.transferControlToOffscreen();
    const worker = new Worker(new URL("./smoke-worker.ts", import.meta.url), { type: "module" });
    const fallback = () => {
      worker.terminate();
      const fresh = document.createElement("canvas");
      deliver = null;
      if (!onPage(fresh)) { host.remove(); breakers.host.remove(); return; } // no WebGL: the plain --bg stays
      canvas.replaceWith(fresh);
      canvas = fresh;
      for (const type of ["look", "focus", "size", "visible"] as const) { const m = last.get(type); if (m) deliver!(m); }
    };
    worker.onmessage = (e) => { if (e.data === "no-webgl") fallback(); };
    worker.onerror = fallback; // the worker didn't load or broke
    worker.postMessage({ type: "init", canvas: off, calm } satisfies SmokeMsg, [off]);
    deliver = (m) => worker.postMessage(m);
  } else if (!onPage(canvas)) {
    return; // no WebGL: the plain --bg stays
  }
  host.append(canvas);
  document.body.prepend(host);
  const breakers = mountHokusai();
  host.after(breakers.host);

  // scene and colors from the current look
  const colors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (name: string) => cs.getPropertyValue(name).trim();
    const scene = SCENES[v("--bg-scene")] ?? 0;
    breakers.show(scene === SCENES.waves);
    const look: Look = {
      scene,
      bg: linearRgb(v("--bg")),
      colA: linearRgb(v("--bg-a")),
      colB: linearRgb(v("--bg-b")),
      colC: linearRgb(v("--bg-c") || v("--bg")),
      colD: linearRgb(v("--bg-d") || v("--bg")),
      colE: linearRgb(v("--bg-e") || v("--bg")),
      colF: linearRgb(v("--bg-f") || v("--bg")),
      lineCol: linearRgb(v("--text")),
    };
    send({ type: "look", look });
  };
  colors();
  new MutationObserver(colors).observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });

  // the canvas renders at reduced resolution (CSS stretches it to the screen)
  const resize = () => {
    const pr = innerWidth < 700 ? 0.5 : 0.75;
    send({ type: "size", w: Math.floor(innerWidth * pr), h: Math.floor(innerHeight * pr) });
  };
  // where the hero kanji stands at the top of the page (the canvas is fixed and
  // never scrolls, so the sun keeps that place); measured on its untransformed box
  const placeFocus = () => {
    const art = document.querySelector(".hero .hero-art");
    if (!art) return;
    const b = art.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + scrollY + b.height / 2;
    const size = Math.min(b.width, b.height);
    send({ type: "focus", focus: [(cx - innerWidth / 2) / innerHeight, (innerHeight / 2 - cy) / innerHeight, size / innerHeight] });
  };
  addEventListener("resize", () => { resize(); placeFocus(); });
  placeFocus();
  resize();
  document.fonts?.ready.then(placeFocus);
  addEventListener("load", placeFocus);
  // a hidden tab draws nothing
  document.addEventListener("visibilitychange", () => send({ type: "visible", on: !document.hidden }));
}
