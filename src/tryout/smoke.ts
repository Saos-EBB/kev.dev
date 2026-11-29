// The smoke behind everything: two inks of the look curling in from the
// edges (domain-warped noise, cut into hard bands so it reads printed, not
// airbrushed). `burst` floods the whole screen with it: that's the cut
// between two scenes. Own canvas at a low resolution: smoke is soft anyway,
// and full-res noise on a phone is too much.
import * as THREE from "three";
import { LOOK } from "./looks";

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
  // smoke hugs the edges, a burst takes the whole screen
  float edge = smoothstep(.12, .8, length(uv * vec2(.75, 1.)));
  float amount = clamp(edge + burst * 1.4, 0., 1.);
  float body = smoothstep(.62 - .25 * amount, .7 - .25 * amount, f) * amount;
  float a = body * step(.5, r.x);
  float b = body * (1. - step(.5, r.x));
  vec3 col = bg;
  col = mix(col, colB, b);
  col = mix(col, colA, a);
  // swirl outlines: contour lines of the smoke, like inked cloud curls
  float iso = fract(f * 9.);
  float w = fwidth(f * 9.) * 1.2;
  float contour = 1. - smoothstep(0., w, min(iso, 1. - iso));
  col = mix(col, lineCol, contour * .6 * body);
  // hard outer edge of each cloud
  float edgeLine = 1. - smoothstep(0., fwidth(f) * 1.5, abs(f - (.62 - .25 * amount)));
  col = mix(col, lineCol, edgeLine * amount * .9);
  gl_FragColor = vec4(col, 1.);
}`;

export function createSmoke(host: HTMLElement) {
  const r = new THREE.WebGLRenderer({ antialias: false });
  r.domElement.className = "tr-smoke";
  host.append(r.domElement);
  const c = (hex: number) => ({ value: new THREE.Color(hex) });
  const uniforms = { res: { value: new THREE.Vector2() }, t: { value: 0 }, burst: { value: 0 }, drift: { value: 0 }, bg: c(LOOK.bg), colA: c(LOOK.smokeA), colB: c(LOOK.smokeB), lineCol: c(LOOK.line) };
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, fragmentShader: frag, vertexShader: "void main(){gl_Position=vec4(position,1.);}" })));
  const cam = new THREE.Camera();
  const resize = () => {
    const scale = innerWidth < 700 ? 0.5 : 0.75;
    r.setPixelRatio(scale);
    r.setSize(innerWidth, innerHeight, false);
    r.getDrawingBufferSize(uniforms.res.value);
  };
  addEventListener("resize", resize);
  resize();
  return (t: number, burst: number, drift: number) => {
    uniforms.t.value = t;
    uniforms.burst.value = burst;
    uniforms.drift.value = drift;
    r.render(scene, cam);
  };
}
