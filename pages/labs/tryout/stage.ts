// The whole picture of /tryout in one shader: paper (or night), a photo
// turned into an ink drawing, and the smoke on top.
//  - Photo → ink: edges become lines (Sobel), dark areas get hatched, darker
//    ones cross-hatched; the border is torn, like a brush ran dry. `reveal`
//    draws it in blotch by blotch, with a rim of the accent color where the
//    ink is still wet.
//  - Smoke: two inks of the look curling in from the edges (domain-warped
//    noise, hard bands so it reads printed). `burst` floods the screen with
//    it: that's the cut between two scenes.
import * as THREE from "three";
import { LOOK } from "./looks";

const frag = /* glsl */ `
precision highp float;
uniform vec2 res;
uniform float t, burst, drift, reveal, hasTex, hatch, inverse;
uniform vec3 bg, colA, colB, lineCol, accent;
uniform sampler2D tex;
uniform vec4 rect; // where the photo sits, in buffer pixels: x, y (bottom left), w, h
vec2 hash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1. + 2. * fract(sin(p) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(dot(hash(i), f), dot(hash(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
             mix(dot(hash(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y) * .5 + .5;
}
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
// how much ink a spot wants: 1 = none. On a dark ground the ink is light, so
// the light parts of the photo get it (scratchboard); transparent stays empty.
float lum(vec2 uv) {
  vec4 c = texture2D(tex, uv);
  float l = dot(c.rgb, vec3(.299, .587, .114));
  return mix(1., mix(l, 1. - l, inverse), c.a);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec3 col = bg;

  // --- photo as ink ---
  if (hasTex > .5) {
    vec2 local = (px - rect.xy) / rect.zw;
    if (local.x > 0. && local.x < 1. && local.y > 0. && local.y < 1.) {
      vec2 wob = vec2(noise(px * .015), noise(px * .015 + 7.)) - .5; // the hand isn't steady
      vec2 uv = local + wob * .006; // the texture is flipped already
      vec2 e = 1.3 / rect.zw;
      float L = lum(uv);
      float gx = lum(uv + vec2(e.x, 0.)) - lum(uv - vec2(e.x, 0.));
      float gy = lum(uv + vec2(0., e.y)) - lum(uv - vec2(0., e.y));
      float line = smoothstep(.07, .2, length(vec2(gx, gy)));
      float s1 = abs(fract((px.x + px.y) / hatch) - .5) * 2.;
      float s2 = abs(fract((px.x - px.y) / hatch) - .5) * 2.;
      float h1 = (1. - smoothstep(.55, .8, s1)) * (1. - smoothstep(.42, .58, L));
      float h2 = (1. - smoothstep(.55, .8, s2)) * (1. - smoothstep(.2, .32, L));
      float solid = 1. - smoothstep(.06, .12, L);
      float a = max(max(line, solid), max(h1, h2) * .85);
      // torn border
      float border = min(min(local.x, 1. - local.x), min(local.y, 1. - local.y));
      a *= smoothstep(0., .05, border + (fbm(px * .02) - .5) * .08);
      // drawn in blotch by blotch
      float n = clamp((fbm(local * 3.5 + 3.) - .25) / .5, 0., 1.);
      float shown = 1. - smoothstep(reveal - .05, reveal, n);
      float wet = shown * smoothstep(reveal - .12, reveal - .03, n);
      col = mix(col, lineCol, a * shown);
      col = mix(col, accent, a * wet);
    }
  }

  // --- smoke ---
  vec2 uv = (px - .5 * res) / res.y;
  vec2 p = uv * 1.6 + vec2(0., drift);
  vec2 q = vec2(fbm(p + t * .04), fbm(p + vec2(5.2, 1.3) - t * .05));
  vec2 r = vec2(fbm(p + 3.5 * q + vec2(1.7, 9.2) + t * .07), fbm(p + 3.5 * q + vec2(8.3, 2.8) - t * .06));
  float f = fbm(p + 3.5 * r);
  float edge = smoothstep(.12, .8, length(uv * vec2(.75, 1.)));
  float amount = clamp(edge + burst * 1.4, 0., 1.);
  float body = smoothstep(.62 - .25 * amount, .7 - .25 * amount, f) * amount;
  col = mix(col, colB, body * (1. - step(.5, r.x)));
  col = mix(col, colA, body * step(.5, r.x));
  float iso = fract(f * 9.);
  float contour = 1. - smoothstep(0., fwidth(f * 9.) * 1.2, min(iso, 1. - iso));
  col = mix(col, lineCol, contour * .6 * body);
  float edgeLine = 1. - smoothstep(0., fwidth(f) * 1.5, abs(f - (.62 - .25 * amount)));
  col = mix(col, lineCol, edgeLine * amount * .9);
  gl_FragColor = vec4(col, 1.);
}`;

export type Placement = { x: number; y: number; w: number; h: number }; // CSS pixels, top-left origin

export function createStage(host: HTMLElement) {
  const r = new THREE.WebGLRenderer({ antialias: false });
  host.append(r.domElement);
  const c = (hex: number) => ({ value: new THREE.Color(hex) });
  const uniforms = {
    res: { value: new THREE.Vector2() },
    t: { value: 0 }, burst: { value: 0 }, drift: { value: 0 }, reveal: { value: 0 }, hasTex: { value: 0 }, hatch: { value: 6 },
    inverse: { value: new THREE.Color(LOOK.bg).getHSL({ h: 0, s: 0, l: 0 }).l < 0.5 ? 1 : 0 },
    tex: { value: null as THREE.Texture | null },
    rect: { value: new THREE.Vector4() },
    bg: c(LOOK.bg), colA: c(LOOK.smokeA), colB: c(LOOK.smokeB), lineCol: c(LOOK.line), accent: c(LOOK.accent),
  };
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, fragmentShader: frag, vertexShader: "void main(){gl_Position=vec4(position,1.);}" })));
  const cam = new THREE.Camera();
  let ratio = 1;
  const resize = () => {
    // sharp enough for the ink lines, capped because the noise is expensive
    ratio = Math.min(devicePixelRatio, 1.5);
    r.setPixelRatio(ratio);
    r.setSize(innerWidth, innerHeight, false);
    r.getDrawingBufferSize(uniforms.res.value);
    uniforms.hatch.value = 5 * ratio;
  };
  addEventListener("resize", resize);
  resize();

  const loader = new THREE.TextureLoader();
  // null if the photo isn't there (yet)
  const load = (url: string) =>
    new Promise<THREE.Texture | null>((ok) =>
      loader.load(url, (tx) => { tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter; ok(tx); }, undefined, () => ok(null)),
    );

  const fromCanvas = (c: HTMLCanvasElement) => {
    const tx = new THREE.CanvasTexture(c);
    tx.generateMipmaps = false;
    tx.minFilter = THREE.LinearFilter;
    return tx;
  };

  return {
    load,
    fromCanvas,
    draw(o: { t: number; burst: number; drift: number; reveal: number; tex: THREE.Texture | null; at: Placement | null }) {
      uniforms.t.value = o.t;
      uniforms.burst.value = o.burst;
      uniforms.drift.value = o.drift;
      uniforms.reveal.value = o.reveal;
      uniforms.tex.value = o.tex;
      uniforms.hasTex.value = o.tex && o.at ? 1 : 0;
      if (o.at) uniforms.rect.value.set(o.at.x * ratio, (innerHeight - o.at.y - o.at.h) * ratio, o.at.w * ratio, o.at.h * ratio);
      r.render(scene, cam);
    },
  };
}
