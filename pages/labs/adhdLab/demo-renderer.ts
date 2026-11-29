// LAB: the wireframe renderer (src/projects/widgets/renderer.ts) as a window
// in the projects page's demo section (demos.ts). Same math, same models,
// same controls — copied, not imported, because the original is built for
// the main page's full-screen facet overlay:
//
// - it takes every wheel turn and key while that overlay is open; here it
//   sits in a page that scrolls, so the wheel only zooms once the visitor
//   has clicked into the window (is-engaged), and keys only go to it while
//   focus is inside. Leaving the window with the mouse or Esc hands both
//   back to the page;
// - its 16 shades come from style.css's :root, which /adhdLab doesn't load:
//   here they are read from the host (demos.css sets them on .lab-dx);
// - while it's on screen and nobody touches it, it turns slowly by itself,
//   so it reads as running before anyone clicks; an interaction stops that;
// - mount() returns stop(), which removes its window listeners.
//
// Loaded lazily by demos.ts, as is every model.

import { UI } from "../../../src/i18n/ui";
import { loadCranium } from "../../../src/projects/widgets/renderer-models/cranium";

interface Model {
  vs: { x: number; y: number; z: number }[];
  fs: number[][];
}

const MODELS = [
  { id: "ducky", label: UI.rModels.ducky },
  { id: "car", label: UI.rModels.car },
  { id: "pochita30", label: UI.rModels.pochita30 },
  { id: "craniumCut01", label: UI.rModels.craniumCut01 },
] as const;

const loaders = import.meta.glob("../../../src/projects/widgets/renderer-models/*.js") as Record<
  string,
  () => Promise<{ default: Model }>
>;

const CAMERA_DISTANCE = 2.5;
const DRAG_SPEED = 0.01;
const KEY_STEP = 0.15;
const ZOOM_STEP = 1.1;
const ZOOM_MIN = 0.1;
const ZOOM_MAX = 40;
const CUT_STEP = 0.05;
const SPIN = 0.004; // radians per frame while idle
const IDLE_MS = 5000; // after the last interaction, it turns again
const AXES = ["x", "y", "z"] as const;
const notches = (e: WheelEvent) => Math.max(-3, Math.min(3, -e.deltaY / (e.deltaMode === 1 ? 3 : 100)));

interface Mesh {
  verts: Float32Array;
  base: Float32Array;
  edges: Uint32Array;
  cuts: Float32Array;
  range: { lo: number; hi: number }[];
}

function buildMesh(model: Model): Mesh {
  const n = model.vs.length;
  const verts = new Float32Array(n * 3);
  model.vs.forEach((v, i) => {
    verts[i * 3] = v.x;
    verts[i * 3 + 1] = v.y;
    verts[i * 3 + 2] = v.z;
  });
  const seen = new Map<number, number>();
  const pairs: number[] = [];
  const cuts: number[] = [];
  const range = AXES.map(() => ({ lo: Infinity, hi: -Infinity }));
  for (const f of model.fs) {
    const centroid = AXES.map((axis, k) => {
      const c = f.reduce((sum, i) => sum + model.vs[i][axis], 0) / f.length;
      if (c < range[k].lo) range[k].lo = c;
      if (c > range[k].hi) range[k].hi = c;
      return c;
    });
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const key = a < b ? a * n + b : b * n + a;
      const at = seen.get(key);
      if (at === undefined) {
        seen.set(key, pairs.length / 2);
        pairs.push(a, b);
        cuts.push(...centroid);
      } else {
        for (let k = 0; k < 3; k++) cuts[at * 3 + k] = Math.min(cuts[at * 3 + k], centroid[k]);
      }
    }
  }
  return { verts, base: verts.slice(), edges: Uint32Array.from(pairs), cuts: Float32Array.from(cuts), range };
}

function rotate(verts: Float32Array, aroundY: number, aroundX: number) {
  const cy = Math.cos(aroundY);
  const sy = Math.sin(aroundY);
  const cx = Math.cos(aroundX);
  const sx = Math.sin(aroundX);
  for (let i = 0; i < verts.length; i += 3) {
    const x = verts[i] * cy - verts[i + 2] * sy;
    let z = verts[i] * sy + verts[i + 2] * cy;
    const y = verts[i + 1] * cx - z * sx;
    z = verts[i + 1] * sx + z * cx;
    verts[i] = x;
    verts[i + 1] = y;
    verts[i + 2] = z;
  }
}

export interface DemoRenderer {
  stop(): void;
  /** On screen or not: the idle turn only runs while it's seen. */
  visible(on: boolean): void;
}

export function mount(host: HTMLElement, hint: string): DemoRenderer {
  host.classList.add("dxr");
  host.innerHTML = `
    <div class="dxr-tabs" role="group" aria-label="${UI.rPick}">
      ${MODELS.map((m, i) => `<button type="button" data-model="${m.id}" aria-pressed="false">${i + 1} ${m.label}</button>`).join("")}
    </div>
    <canvas class="dxr-canvas" tabindex="0" role="img" aria-label="${UI.rCanvas}"></canvas>
    <p class="dxr-status" aria-live="polite"></p>
    <p class="dxr-hint">${hint}</p>
    <div class="dxr-bar">
      <label class="dxr-cut"><span>${UI.rCut}</span><input type="range" min="0" max="1" step="0.005" value="0" /></label>
      <button type="button" data-axis>${UI.rAxis} <b>z</b></button>
      <button type="button" data-zoom="1" aria-label="${UI.rZoom} −">−</button>
      <button type="button" data-zoom="-1" aria-label="${UI.rZoom} +">+</button>
      <button type="button" data-reset>${UI.rReset}</button>
      <span class="dxr-stats" aria-live="polite"></span>
    </div>
  `;
  const canvas = host.querySelector<HTMLCanvasElement>(".dxr-canvas")!;
  const status = host.querySelector<HTMLElement>(".dxr-status")!;
  const stats = host.querySelector<HTMLElement>(".dxr-stats")!;
  const fmt = new Intl.NumberFormat(UI.numberLocale);
  const tabs = [...host.querySelectorAll<HTMLButtonElement>("[data-model]")];
  const ctx = canvas.getContext("2d")!;
  const cutInput = host.querySelector<HTMLInputElement>(".dxr-cut input")!;
  const axisLabel = host.querySelector<HTMLElement>("[data-axis] b")!;

  const st = getComputedStyle(host);
  const SHADES = Array.from({ length: 16 }, (_, i) => st.getPropertyValue(`--shade-${i}`).trim() || "#89bff5");
  const buckets: number[][] = SHADES.map(() => []);
  const cache = new Map<string, Mesh>();
  let mesh: Mesh | null = null;
  let requested = "";
  let pending = 0;
  let projected = new Float32Array(0);
  let distance = CAMERA_DISTANCE;
  let axis = 2;
  let cut = Infinity;
  let stopped = false;

  function draw() {
    pending = 0;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!mesh) return;
    const { verts, edges, cuts } = mesh;
    const n = verts.length / 3;
    if (projected.length !== n * 3) projected = new Float32Array(n * 3);
    const scale = Math.min(w, h) / 2;
    const cx = w / 2;
    const cy = h / 2;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 2; i < verts.length; i += 3) {
      if (verts[i] < lo) lo = verts[i];
      if (verts[i] > hi) hi = verts[i];
    }
    const near = lo + distance;
    const far = hi > lo ? hi + distance : near + 1;
    for (let i = 0; i < n; i++) {
      const z = verts[i * 3 + 2] + distance;
      projected[i * 3] = cx + (verts[i * 3] / z) * scale;
      projected[i * 3 + 1] = cy - (verts[i * 3 + 1] / z) * scale;
      projected[i * 3 + 2] = z;
    }
    for (const b of buckets) b.length = 0;
    for (let e = 0; e < edges.length; e += 2) {
      if (cuts[(e / 2) * 3 + axis] > cut) continue;
      const za = projected[edges[e] * 3 + 2];
      const zb = projected[edges[e + 1] * 3 + 2];
      if (za <= 0.01 || zb <= 0.01) continue;
      const t = Math.min(1, Math.max(0, ((za + zb) / 2 - near) / (far - near)));
      buckets[Math.min(SHADES.length - 1, Math.floor(t * SHADES.length))].push(e);
    }
    ctx.lineWidth = Math.max(1, window.devicePixelRatio || 1);
    for (let s = SHADES.length - 1; s >= 0; s--) {
      ctx.strokeStyle = SHADES[s];
      ctx.beginPath();
      for (const e of buckets[s]) {
        const a = edges[e] * 3;
        const b = edges[e + 1] * 3;
        ctx.moveTo(projected[a], projected[a + 1]);
        ctx.lineTo(projected[b], projected[b + 1]);
      }
      ctx.stroke();
    }
  }
  const schedule = () => {
    if (!pending && !stopped) pending = requestAnimationFrame(draw);
  };

  // ── the idle turn ──
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let seen = false;
  let touched = 0; // time of the last interaction
  let spin = 0;
  const spinFrame = () => {
    spin = 0;
    if (stopped || !seen || still) return;
    if (mesh && performance.now() - touched > IDLE_MS) {
      rotate(mesh.verts, SPIN, 0);
      draw();
    }
    spin = requestAnimationFrame(spinFrame);
  };
  const touch = () => (touched = performance.now());
  const visible = (on: boolean) => {
    seen = on;
    if (on && !spin) spin = requestAnimationFrame(spinFrame);
  };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (w === 0 || h === 0 || (w === canvas.width && h === canvas.height)) return;
    canvas.width = w;
    canvas.height = h;
    schedule();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  async function show(id: string) {
    requested = id;
    tabs.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.model === id)));
    let next = cache.get(id);
    if (!next) {
      status.textContent = UI.rLoading;
      try {
        const model = id === "craniumCut01" ? await loadCranium() : (await loaders[`../../../src/projects/widgets/renderer-models/${id}.js`]()).default;
        next = buildMesh(model);
        cache.set(id, next);
      } catch {
        if (requested === id) status.textContent = UI.rError;
        return;
      }
    }
    if (requested !== id || stopped) return;
    status.textContent = "";
    mesh = next;
    distance = CAMERA_DISTANCE;
    setAxis(2);
    stats.textContent = UI.rStats(fmt.format(next.verts.length / 3), fmt.format(next.edges.length / 2));
    schedule();
  }

  function setCut(value: number) {
    if (!mesh) return;
    const { lo, hi } = mesh.range[axis];
    cut = Math.min(hi, Math.max(lo, value));
    cutInput.value = String((hi - cut) / (hi - lo || 1));
    schedule();
  }
  function setAxis(next: number) {
    axis = next;
    axisLabel.textContent = AXES[axis];
    cut = Infinity;
    cutInput.value = "0";
    schedule();
  }
  const zoom = (by: number) => {
    distance = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, distance * ZOOM_STEP ** by));
    schedule();
  };
  const moveCut = (by: number) => {
    if (mesh) setCut(Math.min(cut, mesh.range[axis].hi) - by * CUT_STEP);
  };
  const reset = () => {
    if (!mesh) return;
    mesh.verts.set(mesh.base);
    distance = CAMERA_DISTANCE;
    setAxis(2);
  };

  // Engaged: the wheel and the keys belong to the renderer, not the page.
  const engage = (on: boolean) => host.classList.toggle("is-engaged", on);

  tabs.forEach((t) => t.addEventListener("click", () => (touch(), void show(t.dataset.model!))));
  cutInput.addEventListener("input", () => {
    if (!mesh) return;
    touch();
    const { lo, hi } = mesh.range[axis];
    setCut(hi - Number(cutInput.value) * (hi - lo));
  });
  host.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t.closest("[data-axis]")) (touch(), setAxis((axis + 1) % 3));
    else if (t.closest("[data-reset]")) (touch(), reset());
    const z = t.closest<HTMLElement>("[data-zoom]");
    if (z) (touch(), zoom(Number(z.dataset.zoom)));
  });
  host.addEventListener("pointerdown", () => engage(true));
  // Releasing the drag's pointer capture sends a pointerleave too, with the
  // pointer still inside: only a real exit hands the wheel back.
  host.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = host.getBoundingClientRect();
    const inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
    if (!inside) engage(false);
  });
  host.addEventListener("wheel", (e) => {
    if (!host.classList.contains("is-engaged")) return; // the page scrolls on
    e.preventDefault();
    e.stopPropagation(); // Lenis listens further up
    touch();
    if (e.buttons & 2 || e.shiftKey) moveCut(notches(e));
    else zoom(notches(e));
  }, { passive: false });
  host.addEventListener("contextmenu", (e) => {
    if (host.classList.contains("is-engaged")) e.preventDefault();
  });

  const pointers = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    touch();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 2) pinch = spread();
  });
  canvas.addEventListener("pointermove", (e) => {
    const last = pointers.get(e.pointerId);
    if (!last || !mesh) return;
    touch();
    const dx = e.clientX - last.x;
    const dy = last.y - e.clientY;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const now = spread();
      zoom(Math.log(pinch / now) / Math.log(ZOOM_STEP));
      pinch = now;
      return;
    }
    rotate(mesh.verts, dx * DRAG_SPEED, dy * DRAG_SPEED);
    schedule();
  });
  const release = (e: PointerEvent) => pointers.delete(e.pointerId);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  // Keys only while focus is inside the window; Esc hands everything back.
  const onKey = (e: KeyboardEvent) => {
    if (!host.contains(document.activeElement)) return;
    if (e.key === "Escape") {
      engage(false);
      (document.activeElement as HTMLElement | null)?.blur();
      return;
    }
    if (e.key === "Tab" || e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return;
    const onControl = (e.target as HTMLElement).matches?.("button, input");
    if (onControl && (e.key === " " || e.key === "Enter")) return;
    if (onControl && e.target === cutInput && e.key.startsWith("Arrow")) return;
    if (!mesh) return;
    const turn: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, KEY_STEP],
      ArrowDown: [0, -KEY_STEP],
    };
    const t = turn[e.key];
    let used = true;
    if (t) {
      rotate(mesh.verts, t[0], t[1]);
      schedule();
    } else if (e.key === "+") zoom(-1);
    else if (e.key === "-") zoom(1);
    else if (e.key === "]") moveCut(1);
    else if (e.key === "[") moveCut(-1);
    else if (e.key === "a" || e.key === "A") setAxis((axis + 1) % 3);
    else if (e.key === "r" || e.key === "R") reset();
    else if (MODELS[Number(e.key) - 1]) void show(MODELS[Number(e.key) - 1].id);
    else used = false;
    if (used) {
      touch();
      e.preventDefault();
      e.stopPropagation();
    }
  };
  window.addEventListener("keydown", onKey, true);

  resize();
  void show(MODELS[0].id);

  return {
    visible,
    stop() {
      stopped = true;
      cancelAnimationFrame(pending);
      cancelAnimationFrame(spin);
      ro.disconnect();
      window.removeEventListener("keydown", onKey, true);
    },
  };
}
