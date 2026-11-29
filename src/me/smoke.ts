// The smoke of the first /tryout: two inks curling in from the screen edges
// (domain-warped noise cut into hard bands, contour lines, an inked outer
// edge). Between two sections it floods the screen for a moment and covers
// the cut. Colors come from the look's tokens (--bg, --smoke-a, --smoke-b,
// --text) and follow the colorway switch. One fullscreen shader on its own
// canvas, rendered at reduced resolution (smoke is soft anyway).
import * as THREE from "three";

const frag = /* glsl */ `
precision highp float;
uniform vec2 res;
uniform float t, burst, drift;
uniform vec3 bg, colA, colB, lineCol;
vec2 hash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1. + 2. * fract(sin(p) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(dot(hash(i), f), dot(hash(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
             mix(dot(hash(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y) * .5 + .5;
}
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * res) / res.y;
  vec2 p = uv * 1.6 + vec2(0., drift);
  vec2 q = vec2(fbm(p + t * .04), fbm(p + vec2(5.2, 1.3) - t * .05));
  vec2 r = vec2(fbm(p + 3.5 * q + vec2(1.7, 9.2) + t * .07), fbm(p + 3.5 * q + vec2(8.3, 2.8) - t * .06));
  float f = fbm(p + 3.5 * r);
  float edge = smoothstep(.12, .8, length(uv * vec2(.75, 1.)));
  float amount = clamp(edge + burst * 1.4, 0., 1.);
  float body = smoothstep(.62 - .25 * amount, .7 - .25 * amount, f) * amount;
  vec3 col = bg;
  col = mix(col, colB, body * (1. - step(.5, r.x)));
  col = mix(col, colA, body * step(.5, r.x));
  float iso = fract(f * 9.);
  float contour = 1. - smoothstep(0., fwidth(f * 9.) * 1.2, min(iso, 1. - iso));
  col = mix(col, lineCol, contour * .6 * body);
  float edgeLine = 1. - smoothstep(0., fwidth(f) * 1.5, abs(f - (.62 - .25 * amount)));
  col = mix(col, lineCol, edgeLine * amount * .9);
  gl_FragColor = vec4(col, 1.);
}`;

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
  const c = () => ({ value: new THREE.Color() });
  const u = { res: { value: new THREE.Vector2() }, t: { value: 0 }, burst: { value: 0 }, drift: { value: 0 }, bg: c(), colA: c(), colB: c(), lineCol: c() };
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, fragmentShader: frag, vertexShader: "void main(){gl_Position=vec4(position,1.);}" })));
  const cam = new THREE.Camera();

  // colors from the current look
  const colors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (name: string) => cs.getPropertyValue(name).trim();
    u.bg.value.set(v("--bg"));
    u.colA.value.set(v("--smoke-a"));
    u.colB.value.set(v("--smoke-b"));
    u.lineCol.value.set(v("--text"));
  };
  colors();
  new MutationObserver(() => { colors(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });

  const resize = () => {
    r.setPixelRatio(innerWidth < 700 ? 0.5 : 0.75);
    r.setSize(innerWidth, innerHeight, false);
    r.getDrawingBufferSize(u.res.value);
  };
  addEventListener("resize", () => { resize(); draw(); });
  resize();

  // burst: how close the nearest section top is to the middle of the screen
  const sections = () => Array.from(document.querySelectorAll<HTMLElement>("#me > section")).slice(1);
  const burst = () => {
    let near = 1e9;
    for (const s of sections()) near = Math.min(near, Math.abs(s.getBoundingClientRect().top - innerHeight * 0.5));
    return Math.max(0, 1 - near / (innerHeight * 0.35)) ** 2;
  };

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();
  let shown = 0;
  const draw = () => r.render(scene, cam);
  const frame = () => {
    shown += (burst() - shown) * 0.12;
    u.t.value = (performance.now() - t0) / 1000;
    u.burst.value = shown;
    u.drift.value = scrollY / innerHeight * 0.35;
    draw();
    requestAnimationFrame(frame);
  };
  if (calm) draw(); // one still frame
  else requestAnimationFrame(frame);
}
