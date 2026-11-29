// The wireframe look from /adhdActivated (aggressive/wire-kit.ts), inked for
// the poster palette: a black fill hides the smoke behind, fine
// lines sit on top. Every part remembers where it belongs, so a scene can fly
// apart and back together (see assemble()).
import * as THREE from "three";
import { LOOK } from "./looks";

export const BG = LOOK.bg;
export const INK = LOOK.line;
export const ACCENT = LOOK.accent;

export type Look = { color?: number; opacity?: number; sketch?: boolean };

// Every line material of a scene, so the scene can fade them as one.
export type Part = THREE.Group & { userData: { line: THREE.LineBasicMaterial; base: number } };

export function part(geo: THREE.BufferGeometry, { color = INK, opacity = 0.55, sketch = false }: Look = {}): Part {
  const g = new THREE.Group() as Part;
  const fill = new THREE.MeshBasicMaterial({ color: BG, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const line = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  g.add(new THREE.Mesh(geo, fill));
  g.add(new THREE.LineSegments(sketch ? new THREE.EdgesGeometry(geo, 20) : new THREE.WireframeGeometry(geo), line));
  g.userData = { line, base: opacity };
  return g;
}

export const at = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
};
export const box = (w: number, h: number, d: number, look?: Look, s = 1) => part(new THREE.BoxGeometry(w, h, d, s, s, s), { sketch: true, ...look });
export const ball = (r: number, look?: Look) => part(new THREE.SphereGeometry(r, 12, 8), look);
export const cyl = (rt: number, rb: number, h: number, look?: Look, seg = 12) => part(new THREE.CylinderGeometry(rt, rb, h, seg, 1), look);
export const pipe = (pts: number[][], r: number, look?: Look) =>
  part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 24, r, 5, false), look);
export const group = (...c: THREE.Object3D[]) => {
  const g = new THREE.Group();
  if (c.length) g.add(...c);
  return g;
};

// A limb hangs down from its joint; turning the joint swings it.
function limb(len: number, r: number, look?: Look) {
  const j = new THREE.Group();
  const geo = new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 3, 8);
  geo.translate(0, -len / 2, 0);
  j.add(part(geo, look));
  const end = new THREE.Group();
  end.position.y = -len;
  j.add(end);
  return { j, end };
}

// A faceless person: shapes only, nobody to recognize. `s` scales it (1 = me,
// about 1.8 m; my son is around 0.6).
export type Figure = ReturnType<typeof figure>;
export function figure(s = 1, look?: Look) {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.95;
  root.add(hips);
  const spine = new THREE.Group();
  hips.add(spine);
  const torsoGeo = new THREE.CapsuleGeometry(0.15, 0.32, 3, 8);
  torsoGeo.translate(0, 0.3, 0);
  spine.add(part(torsoGeo, look));
  const neck = new THREE.Group();
  neck.position.y = 0.62;
  spine.add(neck);
  neck.add(at(ball(0.115, look), 0, 0.14, 0));
  const arm = (side: number) => {
    const sh = new THREE.Group();
    sh.position.set(0.2 * side, 0.55, 0);
    spine.add(sh);
    const up = limb(0.3, 0.045, look);
    sh.add(up.j);
    const lo = limb(0.28, 0.04, look);
    up.end.add(lo.j);
    return { sh: up.j, el: lo.j, hand: lo.end };
  };
  const leg = (side: number) => {
    const th = limb(0.45, 0.065, look);
    th.j.position.x = 0.1 * side;
    hips.add(th.j);
    const sh = limb(0.45, 0.05, look);
    th.end.add(sh.j);
    return { hip: th.j, knee: sh.j };
  };
  const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1);
  root.scale.setScalar(s);
  // Angles in radians; forward is +z. Arms: [forward, out, elbow]; legs: [forward, out, knee].
  const pose = (p: { lean?: number; head?: number; turn?: number; y?: number; la?: number[]; ra?: number[]; ll?: number[]; rl?: number[] }) => {
    spine.rotation.x = p.lean ?? 0;
    spine.rotation.y = p.turn ?? 0;
    neck.rotation.x = p.head ?? 0;
    hips.position.y = p.y ?? 0.95;
    const a = (j: { sh: THREE.Group; el: THREE.Group }, v: number[] = [], side: number) => {
      j.sh.rotation.set(-(v[0] ?? 0), 0, (v[1] ?? 0.08) * side);
      j.el.rotation.set(-(v[2] ?? 0), 0, 0);
    };
    const l = (j: { hip: THREE.Group; knee: THREE.Group }, v: number[] = [], side: number) => {
      j.hip.rotation.set(-(v[0] ?? 0), 0, (v[1] ?? 0) * side);
      j.knee.rotation.set(v[2] ?? 0, 0, 0);
    };
    a(L, p.la, 1); a(R, p.ra, -1); l(LL, p.ll, 1); l(RL, p.rl, -1);
  };
  pose({});
  return { root, pose, neck, hands: { l: L.hand, r: R.hand } };
}

// Sitting at a desk, hands on the keys.
export const SIT = { lean: 0.15, y: 0.5, ll: [Math.PI / 2, 0.05, Math.PI / 2], rl: [Math.PI / 2, 0.05, Math.PI / 2], la: [0.5, 0.15, 1.2], ra: [0.5, 0.15, 1.2] };

// After a scene is built: remember every part's place and a random spot to
// fly in from.
export function prepare(root: THREE.Object3D, spread = 9) {
  // Only the outermost groups of the scene fly; a figure flies as one piece.
  const parts = root.children.map((o) => {
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize();
    return {
      o,
      home: o.position.clone(),
      homeR: o.rotation.clone(),
      from: o.position.clone().addScaledVector(dir, spread * (0.6 + Math.random())),
      spin: new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6),
    };
  });
  const bases = new Map<THREE.LineBasicMaterial, number>();
  root.traverse((c) => { const u = (c as Part).userData; if (u?.line) bases.set(u.line, u.base); });
  // e: 1 = in place, 0 = scattered. Parts arrive one after another.
  return (e: number, calm = false) => {
    root.visible = e > 0.001;
    parts.forEach((p, i) => {
      // later parts start later: each gets its own slice of 0..1
      const lag = (i / Math.max(1, parts.length)) * 0.4;
      const k = ease(clamp((e - lag) / (1 - lag)));
      const away = calm ? 0 : 1 - k;
      p.o.position.lerpVectors(p.home, p.from, away);
      p.o.rotation.set(p.homeR.x + p.spin.x * away, p.homeR.y + p.spin.y * away, p.homeR.z + p.spin.z * away);
    });
    for (const [m, b] of bases) m.opacity = b * clamp(e * 1.4);
  };
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
