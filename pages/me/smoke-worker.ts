// The background shader's loop in a worker (smoke-gl.ts): smoke.ts hands
// over the canvas and sends size, colors and the sun's place; every frame
// is drawn here, off the page's main thread.
import { createSmoke, type SmokeMsg } from "./smoke-gl";

type Loop = ReturnType<typeof createSmoke>;
let loop: Loop = null;
const queue: SmokeMsg[] = [];

const scope = self as unknown as { requestAnimationFrame?: (cb: (t: number) => void) => number };
const raf = scope.requestAnimationFrame
  ? (cb: (t: number) => void) => scope.requestAnimationFrame!(cb)
  : (cb: (t: number) => void) => setTimeout(() => cb(performance.now()), 16);

const apply = (m: SmokeMsg) => {
  if (!loop) return;
  if (m.type === "size") loop.size(m.w, m.h);
  else if (m.type === "look") loop.look(m.look);
  else if (m.type === "focus") loop.focus(m.focus);
  else if (m.type === "visible") loop.visible(m.on);
};

self.onmessage = (e: MessageEvent<SmokeMsg>) => {
  const m = e.data;
  if (m.type === "init") {
    loop = createSmoke(m.canvas, raf, m.calm);
    if (!loop) { self.postMessage("no-webgl"); return; }
    queue.splice(0).forEach(apply);
    return;
  }
  if (loop) apply(m);
  else queue.push(m);
};
