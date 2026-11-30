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
import * as THREE from "three";
import { calm } from "./motion";
import { mountHokusai } from "./hokusai";

const frag = /* glsl */ `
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

const SCENES: Record<string, number> = { smoke: 0, waves: 1, eclipse: 2 };

export function mountSmoke() {
  const host = document.createElement("div");
  host.className = "smoke-bg";
  host.setAttribute("aria-hidden", "true");
  document.body.prepend(host);
  let r: THREE.WebGLRenderer;
  try {
    r = new THREE.WebGLRenderer({ antialias: false });
  } catch {
    return; // no WebGL: the plain --bg stays
  }
  host.append(r.domElement);
  const breakers = mountHokusai();
  host.after(breakers);
  const c = () => ({ value: new THREE.Color() });
  const u = { res: { value: new THREE.Vector2() }, t: { value: 0 }, scene: { value: 0 }, focus: { value: new THREE.Vector3(0.42, 0.1, 0.45) }, bg: c(), colA: c(), colB: c(), colC: c(), colD: c(), colE: c(), colF: c(), lineCol: c() };
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, fragmentShader: frag, vertexShader: "void main(){gl_Position=vec4(position,1.);}" })));
  const cam = new THREE.Camera();

  // scene and colors from the current look
  const colors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (name: string) => cs.getPropertyValue(name).trim();
    u.scene.value = SCENES[v("--bg-scene")] ?? 0;
    breakers.hidden = u.scene.value !== SCENES.waves;
    u.bg.value.set(v("--bg"));
    u.colA.value.set(v("--bg-a"));
    u.colB.value.set(v("--bg-b"));
    u.colC.value.set(v("--bg-c") || v("--bg"));
    u.colD.value.set(v("--bg-d") || v("--bg"));
    u.colE.value.set(v("--bg-e") || v("--bg"));
    u.colF.value.set(v("--bg-f") || v("--bg"));
    u.lineCol.value.set(v("--text"));
  };
  colors();
  new MutationObserver(() => { colors(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });

  const resize = () => {
    r.setPixelRatio(innerWidth < 700 ? 0.5 : 0.75);
    r.setSize(innerWidth, innerHeight, false);
    r.getDrawingBufferSize(u.res.value);
  };
  // where the hero kanji stands at the top of the page (the canvas is fixed and
  // never scrolls, so the sun keeps that place); measured on its untransformed box
  const placeFocus = () => {
    const art = document.querySelector(".hero .hero-art");
    if (!art) return;
    const b = art.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + scrollY + b.height / 2;
    const size = Math.min(b.width, b.height);
    u.focus.value.set((cx - innerWidth / 2) / innerHeight, (innerHeight / 2 - cy) / innerHeight, size / innerHeight);
  };
  addEventListener("resize", () => { resize(); placeFocus(); draw(); });
  resize();
  placeFocus();
  document.fonts?.ready.then(() => { placeFocus(); draw(); });
  addEventListener("load", () => { placeFocus(); draw(); });

  const t0 = performance.now();
  const draw = () => r.render(scene, cam);
  const frame = () => {
    u.t.value = (performance.now() - t0) / 1000;
    draw();
    requestAnimationFrame(frame);
  };
  if (calm) draw(); // one still frame
  else requestAnimationFrame(frame);
}
