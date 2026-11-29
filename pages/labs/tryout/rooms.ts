// My room and the balcony, rebuilt instead of photographed: no real photo of
// home on the web. Plain white shapes, lit from one side, rendered once into a
// picture; stage.ts then inks that picture like any photo (edges → lines,
// shade → hatching), so it reads drawn, not rendered. Nobody in them: people
// come from real photos.
import * as THREE from "three";

const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
type V3 = [number, number, number];
const mesh = (geo: THREE.BufferGeometry, [x, y, z]: V3, [rx, ry, rz]: V3 = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
};
const box = (w: number, h: number, d: number, at: V3, rot?: V3) => mesh(new THREE.BoxGeometry(w, h, d), at, rot);
const cyl = (r: number, h: number, at: V3, rot?: V3, seg = 16) => mesh(new THREE.CylinderGeometry(r, r, h, seg), at, rot);
const tube = (pts: V3[], r: number) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, 6), [0, 0, 0]);
const legs = (w: number, d: number, h: number, t: number, [x, y, z]: V3) =>
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(t, h, t, [x + (a * (w - t)) / 2, y + h / 2, z + (b * (d - t)) / 2]));

function laptop(at: V3, ry = 0, open = 1.9) {
  const g = new THREE.Group();
  g.add(box(0.34, 0.015, 0.23, [0, 0, 0]));
  const lid = new THREE.Group();
  lid.position.set(0, 0.008, -0.115);
  lid.rotation.x = -open + Math.PI / 2;
  lid.add(box(0.34, 0.01, 0.23, [0, 0, -0.115]));
  g.add(lid);
  g.position.set(...at);
  g.rotation.y = ry;
  return g;
}

// --- the room: giant bed, clothes rails, a desk of barely a square metre ---
function bude() {
  const s = new THREE.Scene();
  // floor and two walls
  s.add(box(5, 0.04, 4, [0.2, -0.02, -0.2]), box(5, 2.6, 0.06, [0.2, 1.3, -2.2]), box(0.06, 2.6, 4, [-2.3, 1.3, -0.2]));
  // bed 1.8 × 2 m
  const bx = -1.35, bz = -1.15;
  s.add(
    box(1.8, 0.3, 2.05, [bx, 0.15, bz]),
    mesh(new THREE.BoxGeometry(1.76, 0.22, 2.0, 1, 1, 1), [bx, 0.41, bz]),
    box(1.8, 0.75, 0.08, [bx, 0.55, bz - 1.04]),
    mesh(new THREE.CapsuleGeometry(0.09, 0.42, 4, 10), [bx - 0.42, 0.6, bz - 0.78], [0, 0, Math.PI / 2]),
    mesh(new THREE.CapsuleGeometry(0.09, 0.42, 4, 10), [bx + 0.42, 0.6, bz - 0.78], [0, 0, Math.PI / 2]),
    box(1.78, 0.08, 1.3, [bx, 0.56, bz + 0.3], [-0.03, 0, 0.01]),
  );
  // two clothes rails, shirts on hangers
  const rail = (x: number, z: number, ry: number) => {
    const g = new THREE.Group();
    g.add(cyl(0.015, 1.7, [-0.6, 0.85, 0]), cyl(0.015, 1.7, [0.6, 0.85, 0]), cyl(0.015, 1.24, [0, 1.7, 0], [0, 0, Math.PI / 2]), box(1.3, 0.03, 0.4, [0, 0.02, 0]));
    for (let i = 0; i < 8; i++) {
      const x0 = -0.52 + i * 0.148, len = 0.55 + ((i * 7) % 3) * 0.16;
      g.add(tube([[x0 - 0.12, 1.56, 0], [x0, 1.67, 0], [x0 + 0.12, 1.56, 0]], 0.006));
      g.add(box(0.26, len, 0.05, [x0, 1.56 - len / 2, 0], [0, 0.45 - i * 0.07, 0]));
    }
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    return g;
  };
  s.add(rail(-0.05, -1.95, 0), rail(1.95, -0.9, -Math.PI / 2));
  // the desk: 1 × 0.6 m
  const top = 0.74, dx = 0.9, dz = -0.4;
  s.add(box(1.0, 0.03, 0.6, [dx, top, dz]), ...legs(1.0, 0.6, top, 0.035, [dx, 0, dz]));
  // monitor, laptop on its stand, keyboard, mouse, college pad, pens
  s.add(
    box(0.62, 0.37, 0.03, [dx + 0.15, top + 0.4, dz - 0.18]),
    box(0.04, 0.2, 0.04, [dx + 0.15, top + 0.12, dz - 0.2]),
    box(0.22, 0.012, 0.16, [dx + 0.15, top + 0.02, dz - 0.2]),
    box(0.26, 0.012, 0.24, [dx - 0.32, top + 0.1, dz - 0.12], [0.3, 0, 0]),
    box(0.02, 0.1, 0.02, [dx - 0.32, top + 0.05, dz - 0.2]),
    laptop([dx - 0.32, top + 0.14, dz - 0.1], 0, 1.75),
    mesh(new THREE.BoxGeometry(0.4, 0.02, 0.13), [dx + 0.1, top + 0.025, dz + 0.13]),
    mesh(new THREE.SphereGeometry(0.03, 12, 8).scale(1, 0.5, 1.6), [dx + 0.4, top + 0.03, dz + 0.14]),
    box(0.21, 0.014, 0.297, [dx - 0.3, top + 0.022, dz + 0.16], [0, 0.25, 0]),
    cyl(0.005, 0.14, [dx - 0.13, top + 0.024, dz + 0.2], [Math.PI / 2, 0, 0.6], 8),
    cyl(0.005, 0.14, [dx - 0.1, top + 0.024, dz + 0.24], [Math.PI / 2, 0, 0.9], 8),
  );
  // chair, pulled out
  s.add(cyl(0.23, 0.07, [dx + 0.05, 0.48, dz + 0.55]), cyl(0.025, 0.45, [dx + 0.05, 0.24, dz + 0.55]), box(0.42, 0.45, 0.05, [dx + 0.05, 0.78, dz + 0.78], [0.12, 0, 0]));
  return { s, cam: [-0.6, 2.9, 3.4] as V3, look: [0.1, 0.6, -0.7] as V3 };
}

// --- balcony at night: laptop, Red Bull, ashtray ---
function balkon() {
  const s = new THREE.Scene();
  s.add(box(3.4, 0.12, 1.7, [0, -0.06, 0]), box(3.4, 2.6, 0.08, [0, 1.3, -0.86]), box(0.95, 2.1, 0.1, [-0.9, 1.05, -0.8]));
  s.add(box(3.4, 0.06, 0.06, [0, 1.0, 0.82]));
  for (let i = 0; i < 18; i++) s.add(box(0.025, 0.96, 0.025, [-1.6 + i * 0.19, 0.49, 0.82]));
  // chair
  s.add(box(0.5, 0.04, 0.45, [0.1, 0.42, -0.1]), box(0.5, 0.52, 0.04, [0.1, 0.7, -0.33], [-0.2, 0, 0]), ...legs(0.5, 0.45, 0.42, 0.03, [0.1, 0, -0.1]));
  // little round table with laptop, can, ashtray and a cigarette
  const tx = 0.85, tz = 0.15, top = 0.57;
  s.add(cyl(0.3, 0.03, [tx, top - 0.015, tz], undefined, 32), cyl(0.025, top, [tx, top / 2, tz]), cyl(0.18, 0.02, [tx, 0.01, tz], undefined, 24));
  s.add(laptop([tx - 0.05, top + 0.008, tz - 0.02], -0.5, 1.85));
  s.add(cyl(0.033, 0.168, [tx + 0.2, top + 0.084, tz + 0.12], undefined, 20));
  s.add(cyl(0.06, 0.025, [tx + 0.12, top + 0.012, tz + 0.2], undefined, 20), cyl(0.005, 0.085, [tx + 0.16, top + 0.03, tz + 0.21], [0, 0, Math.PI / 2 - 0.25], 8));
  return { s, cam: [2.4, 1.9, 3.0] as V3, look: [0.3, 0.6, -0.1] as V3 };
}

const ROOMS = { bude, balkon };
export type Room = keyof typeof ROOMS;

// One render each, at a fixed size; the canvas then goes to stage.ts as a texture.
export function renderRoom(name: Room, w = 1400, h = 1000): HTMLCanvasElement {
  const { s, cam, look } = ROOMS[name]();
  s.add(new THREE.AmbientLight(0xffffff, 0.45));
  const sun = new THREE.DirectionalLight(0xffffff, 1.0);
  sun.position.set(-3, 5, 4);
  s.add(sun);
  const side = new THREE.DirectionalLight(0xffffff, 0.35);
  side.position.set(4, 1, -1);
  s.add(side);
  const camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 50);
  camera.position.set(...cam);
  camera.lookAt(...look);
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(w, h, false);
  r.setClearColor(0xffffff, 0);
  r.render(s, camera);
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  out.getContext("2d")!.drawImage(r.domElement, 0, 0);
  r.dispose();
  r.forceContextLoss();
  return out;
}
