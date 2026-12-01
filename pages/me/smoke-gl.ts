// The background shader of /me (smoke.ts) and the loop that draws it, in
// plain WebGL2 (no three.js: one full-screen triangle needs none of it). The
// same code runs in a worker on an OffscreenCanvas (smoke-worker.ts), so the
// shader never holds up the page's main thread, or, where a browser can't
// hand a canvas to a worker, on the page itself.
//
// Matches what three.js r170 drew before: the colors go in as linear values
// (three converted every THREE.Color from sRGB) and the shader writes them
// out unconverted (a ShaderMaterial gets no output conversion), no
// antialiasing, opaque canvas.

export const frag = /* glsl */ `
precision highp float;
uniform vec2 res;
uniform float t, scene;
// the hero kanji at the start of the page: centre (uv) and size (in uv units);
// the sun and the black sun sit right behind it
uniform vec3 focus;
uniform vec3 bg, colA, colB, colC, colD, colE, colF, lineCol;
vec2 hash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1. + 2. * fract(sin(p) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(dot(hash(i), f), dot(hash(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
             mix(dot(hash(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y) * .5 + .5;
}
float hash1(float n) { return fract(sin(n) * 43758.5453); }
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
// a sigil: three strokes between points of a 3x3 grid, picked by the cell's hash
float sigil(vec2 p, float cell) {
  float d = 1e3;
  for (int i = 0; i < 3; i++) {
    float h1 = hash1(cell * 12.9898 + float(i) * 78.233), h2 = hash1(cell * 39.346 + float(i) * 11.135);
    vec2 a = (vec2(mod(floor(h1 * 9.), 3.), floor(h1 * 3.)) - 1.) * .3;
    vec2 b = (vec2(mod(floor(h2 * 9.), 3.), floor(h2 * 3.)) - 1.) * .3;
    if (length(a - b) < .01) b = -a + vec2(.0, .3);
    d = min(d, sdSeg(p, a, b));
  }
  return d;
}
// a ring of sigils between radii q0..q1 (q = r / R), n cells, turning with spin
float sigilRing(float q, float a, float q0, float q1, float n, float spin) {
  if (q < q0 || q > q1) return 0.;
  float ang = (a + spin) * n;
  float cell = floor(ang);
  vec2 lp = vec2((fract(ang) - .5) * 6.2832 * (q0 + q1) * .5 / n / (q1 - q0), (q - (q0 + q1) * .5) / (q1 - q0));
  float d = sigil(lp * 1.15, cell + floor(n));
  return 1. - smoothstep(.05, .05 + fwidth(lp.y) * 1.5, d);
}
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= .5; } return s; }

// a: ink A, b: ink B, line: contours
vec3 smoke(vec2 uv) {
  // the warp amplifies time a lot (two 3.5x stages), so the clock runs slow:
  // the shapes creep, they never churn
  float T = t * .12;
  vec2 p = uv * 1.6 + vec2(T * .1, -T * .07);
  vec2 q = vec2(fbm(p + T * .05), fbm(p + vec2(5.2, 1.3) - T * .06));
  vec2 r = vec2(fbm(p + 3.5 * q + vec2(1.7, 9.2) + T * .085), fbm(p + 3.5 * q + vec2(8.3, 2.8) - T * .075));
  float f = fbm(p + 3.5 * r);
  float amount = smoothstep(.12, .8, length(uv * vec2(.75, 1.)));
  float body = smoothstep(.62 - .25 * amount, .7 - .25 * amount, f) * amount;
  vec3 col = bg;
  col = mix(col, colB, body * (1. - step(.5, r.x)));
  col = mix(col, colA, body * step(.5, r.x));
  float iso = fract(f * 9.);
  float contour = 1. - smoothstep(0., fwidth(f * 9.) * 1.2, min(iso, 1. - iso));
  col = mix(col, lineCol, contour * .6 * body);
  float edgeLine = 1. - smoothstep(0., fwidth(f) * 1.5, abs(f - (.62 - .25 * amount)));
  return mix(col, lineCol, edgeLine * amount * .9);
}

// --- waves: the dusk sky behind the Hokusai breakers (moodboard: the two wave prints)
// bg: night indigo, a: deep wave blue, b: light wave blue, c: dusk red,
// d: orange, e: magenta, f: sun yellow, line: foam/cream
vec3 duskSky(vec2 uv) {
  // cloud banks: stretched, warped noise cut into hard color steps with a
  // dark contour on every step, like the layered clouds of a woodblock print
  vec2 p = vec2(uv.x * 1.1 + t * .008, uv.y * 3.2);
  float f = fbm(p + 1.3 * vec2(fbm(p * 1.4 + t * .012), fbm(p * 1.4 + 4.1 - t * .01)));
  float v = clamp(uv.y * 1.05 + .42 + (f - .5) * 1.2, 0., 1.);
  float step5 = floor(v * 5.);
  vec3 col = step5 < 1. ? colD : step5 < 2. ? colC : step5 < 3. ? colE : step5 < 4. ? mix(colE, bg, .5) : mix(colE, bg, .8);
  float edge = fract(v * 5.);
  col = mix(col, bg * .6, (1. - smoothstep(0., fwidth(v * 5.) * 1.4, min(edge, 1. - edge))) * .55);
  // the sun: big and glowing, like a woodblock bokashi: a hot pale core
  // fading to orange at the rim, paper grain, a wide warm glow with two faint
  // halo rings, and cloud bands drifting across its lower half, each with
  // wavy edges, its own shading and an ink line
  vec2 sc = focus.xy;
  float sd = length(uv - sc), R = focus.z * .5;
  float q = sd / R;
  // glow and halos outside the disc
  float outside = max(sd - R, 0.);
  col = mix(col, colD, exp(-outside * 4.5) * .55);
  col = mix(col, colF, exp(-outside * 14.) * .45);
  for (int i = 1; i <= 2; i++) {
    float hr = R * (1.18 + .2 * float(i));
    col = mix(col, colF, (1. - smoothstep(0., fwidth(sd) * 1.5 + .0015, abs(sd - hr))) * .22 / float(i));
  }
  // the disc: core to rim, a slight offset hot spot, grain
  vec3 sun = mix(mix(colF, vec3(1., .98, .9), .55), colF, smoothstep(0., .55, length(uv - sc - vec2(-.04, .05)) / R));
  sun = mix(sun, colD, pow(smoothstep(.45, 1., q), 1.6) * .85);
  sun *= .94 + .1 * noise(uv * 420.);
  float disc = 1. - smoothstep(R, R + fwidth(sd) * 1.5, sd);
  col = mix(col, sun, disc);
  col = mix(col, colD * .55, (1. - smoothstep(0., fwidth(sd) * 1.5 + .001, abs(sd - R))) * .7); // rim line
  // cloud bands across the lower half
  float by = (uv.y - sc.y) * 13. + .3 + sin(uv.x * 9. + t * .05) * .12 + (noise(vec2(uv.x * 6. + t * .02, 3.)) - .5) * .25;
  float bf = fract(by);
  float reach = smoothstep(R * (1.45 + .25 * noise(vec2(floor(by), 7.))), R * .95, sd); // each band its own length, soft ends
  float band = smoothstep(.56, .6, bf) * smoothstep(.98, .94, bf) * step(uv.y, sc.y - .01) * reach;
  vec3 cloud = mix(colC, colD, smoothstep(.6, .95, bf));
  col = mix(col, cloud, band);
  float bl = 1. - smoothstep(0., fwidth(by) * 1.5, abs(bf - .58));
  col = mix(col, bg * .6, bl * step(uv.y, sc.y - .01) * reach * .6);
  return col;
}

// the breakers themselves are SVG layers in front of this sky (hokusai.ts)
vec3 waves(vec2 uv) { return duskSky(uv); }

// --- eclipse: an engraved seal of a black sun (moodboard: the crimson print)
// bg: dark maroon, a: sky glow, b: engraving rose, c: rim glow, line: bone
vec3 eclipse(vec2 uv) {
  vec2 c = uv - focus.xy;
  float r = length(c), a = atan(c.y, c.x) / 6.2832; // -.5 .. .5
  float R = focus.z * .55;
  vec3 col = mix(bg, colA, exp(-max(r - R, 0.) * 1.6));
  // engraving: fine diagonal hatching over everything, denser near the sun
  float hl = (uv.y + uv.x * .2) * 90.;
  float hd = min(fract(hl), 1. - fract(hl));
  float hatch = 1. - smoothstep(fwidth(hl) * .5, fwidth(hl) * 1.5, hd - .05);
  col = mix(col, colB * .6, hatch * .22 * (.6 + exp(-r * 2.5)));
  // rays out of the rim
  float ra = (a + t * .002) * 144.;
  float ray = 1. - smoothstep(0., fwidth(ra) * 1.5, abs(fract(ra) - .5) - .38);
  col = mix(col, colB, ray * smoothstep(R + .6, R, r) * step(R, r) * .5);
  // a muted glow hugging the rim, breathing a little
  col = mix(col, colC, exp(-max(r - R, 0.) * 14.) * (.5 + .1 * sin(t * .4)) * step(R, r));
  // an outer, fainter circle of sigils around the sun
  float oq = r / R;
  float outer = sigilRing(oq, a, 1.3, 1.48, 44., -t * .002);
  float oring = (1. - smoothstep(0., fwidth(oq) * 1.5, abs(oq - 1.28))) + (1. - smoothstep(0., fwidth(oq) * 1.5, abs(oq - 1.5)));
  col = mix(col, colB, clamp(outer + oring, 0., 1.) * .45);
  if (r < R) {
    col = bg * .32;
    float q = r / R;
    vec2 pq = c / R;
    // ring borders
    float rb = 1.;
    for (int i = 0; i < 4; i++) {
      float rr = i == 0 ? .97 : i == 1 ? .86 : i == 2 ? .82 : .25;
      rb = min(rb, abs(q - rr));
    }
    float lines = 1. - smoothstep(0., fwidth(q) * 1.5, rb);
    // outer band: sigils, turning slowly
    float runes = sigilRing(q, a, .865, .965, 36., t * .004);
    // the inverted pentagram, point down, inscribed in the .82 circle
    float rot = t * .006;
    float star = 1e3;
    float dots = 0.;
    for (int k = 0; k < 5; k++) {
      float a0 = -1.5708 + float(k) * 1.2566 + rot;
      vec2 A = .82 * vec2(cos(a0), sin(a0)), B = .82 * vec2(cos(a0 + 2.5133), sin(a0 + 2.5133));
      star = min(star, sdSeg(pq, A, B));
      // a small sigil seal at every point
      float dp = length(pq - A * 1.0);
      dots += 1. - smoothstep(0., fwidth(q) * 1.5, abs(dp - .05));
    }
    float starL = 1. - smoothstep(.007, .007 + fwidth(q) * 1.5, star);
    // centre: fine concentric rings
    float cr = q * 40.;
    float center = (1. - smoothstep(0., fwidth(cr) * 1.5, abs(fract(cr) - .5) - .35)) * step(q, .25) * .5;
    col = mix(col, colB, clamp(lines + runes + starL + dots + center, 0., 1.) * .95);
  }

  // the thin bright rim: the last light around the black sun
  float rim = 1. - smoothstep(0., fwidth(r) * 1.5 + .0015, abs(r - R));
  col = mix(col, lineCol, rim * .9);
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * res) / res.y;
  vec3 col = scene < .5 ? smoke(uv) : scene < 1.5 ? waves(uv) : eclipse(uv);
  gl_FragColor = vec4(col, 1.);
}`;

const vert = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0., 1.); }`;

// what three.js put in front of a ShaderMaterial's fragment shader on WebGL2
const fragPrefix = `#version 300 es
precision highp float;
precision highp int;
out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
`;

/** sRGB hex (#rgb / #rrggbb) to linear RGB, as THREE.Color.set() stored it. */
export function linearRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.replace(/./g, "$&$&");
  const n = parseInt(h, 16);
  const lin = (c: number) => (c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4));
  return [lin(((n >> 16) & 255) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)];
}

export type Rgb = [number, number, number];
export type Look = { scene: number; bg: Rgb; colA: Rgb; colB: Rgb; colC: Rgb; colD: Rgb; colE: Rgb; colF: Rgb; lineCol: Rgb };
/** Messages from the page to the loop (smoke.ts -> smoke-worker.ts). */
export type SmokeMsg =
  | { type: "init"; canvas: OffscreenCanvas; calm: boolean }
  | { type: "size"; w: number; h: number }
  | { type: "look"; look: Look }
  | { type: "focus"; focus: [number, number, number] }
  | { type: "visible"; on: boolean };

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Raf = (cb: (t: number) => void) => unknown;

/**
 * The drawing loop. `raf`: the frame clock (requestAnimationFrame of the
 * page or of the worker). Returns null without WebGL2 (the plain --bg stays,
 * as before).
 *
 * Weak devices: a GPU-less machine draws this shader in software (SwiftShader,
 * llvmpipe …) at a few frames a second and with the whole CPU. There it runs
 * at 20 frames a second and two thirds of the resolution (each canvas pixel
 * is already 1.33-2 screen pixels, the bands and smoke are soft and creep
 * slowly, so neither shows). Everywhere else nothing changes: every frame, at
 * the resolution smoke.ts asks for.
 */
export function createSmoke(canvas: Canvas, raf: Raf, calm: boolean) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false }) as WebGL2RenderingContext | null;
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fragPrefix + frag));
  gl.bindAttribLocation(prog, 0, "position");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  // one triangle over the whole screen
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const loc = (n: string) => gl.getUniformLocation(prog, n);
  const U = { res: loc("res"), t: loc("t"), scene: loc("scene"), focus: loc("focus") };
  const cols = ["bg", "colA", "colB", "colC", "colD", "colE", "colF", "lineCol"] as const;
  const colLoc = Object.fromEntries(cols.map((c) => [c, loc(c)])) as Record<(typeof cols)[number], WebGLUniformLocation | null>;
  gl.uniform3f(U.focus, 0.42, 0.1, 0.45);

  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
  const scale = software ? 2 / 3 : 1;
  const minGap = software ? 1000 / 20 - 2 : 0;

  let w = 0, h = 0;
  const t0 = performance.now();
  const draw = (now = performance.now()) => {
    if (!w || !h) return;
    gl.uniform1f(U.t, (now - t0) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  let visible = true, running = false, last = 0;
  const frame = (now: number) => {
    if (!visible) { running = false; return; }
    if (now - last >= minGap) { last = now; draw(now); }
    raf(frame);
  };
  const start = () => {
    if (calm || running || !visible) return;
    running = true;
    raf(frame);
  };
  return {
    /** drawing buffer size in canvas pixels (what three's setPixelRatio + setSize gave) */
    size(cw: number, ch: number) {
      w = Math.max(1, Math.floor(cw * scale));
      h = Math.max(1, Math.floor(ch * scale));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.res, w, h);
      draw();
      start();
    },
    look(l: Look) {
      gl.uniform1f(U.scene, l.scene);
      for (const c of cols) gl.uniform3f(colLoc[c], ...l[c]);
      draw();
    },
    focus(f: [number, number, number]) {
      gl.uniform3f(U.focus, ...f);
      draw();
    },
    visible(on: boolean) {
      visible = on;
      start();
    },
  };
}
