// The rooms of /tryout. Each is built around the origin; main.ts flies one
// apart and the next together while the page scrolls. Top-level children of
// a scene are what flies (kit.ts prepare()), so anything that moves by itself
// lives one level deeper.
import * as THREE from "three";
import { ACCENT, INK, SIT, at, ball, box, cyl, figure, group, part, pipe } from "./kit";

export type Scene = {
  root: THREE.Group;
  cam: THREE.Vector3;
  look: THREE.Vector3;
  tick?: (time: number, f: number) => void;
};
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const BLUE = { color: ACCENT, opacity: 0.9 };

// --- shared props ---------------------------------------------------------

function laptop(open = 1.9) {
  const lid = group(at(box(0.34, 0.01, 0.23), 0, 0, -0.115));
  lid.rotation.x = -open + Math.PI / 2;
  const screen = at(box(0.3, 0.002, 0.19, BLUE), 0, 0.007, -0.115);
  lid.add(screen);
  return group(box(0.34, 0.015, 0.23), at(lid, 0, 0.008, -0.115));
}

// Lines of "code" on a screen that grow and shrink.
function codeLines(w: number, h: number, n = 8) {
  const g = new THREE.Group();
  const lines: THREE.Object3D[] = [];
  for (let i = 0; i < n; i++) {
    const l = box(w, 0.006, 0.002, BLUE);
    l.position.set(0, h / 2 - (i + 0.5) * (h / n), 0);
    g.add(l);
    lines.push(l);
  }
  const tick = (t: number) =>
    lines.forEach((l, i) => {
      const s = 0.2 + 0.8 * Math.abs(Math.sin(t * 0.7 + i * 1.7));
      l.scale.x = s;
      l.position.x = -(w * (1 - s)) / 2 + (i % 3) * 0.01;
    });
  return { g, tick };
}

function smoke(n = 40) {
  const pos = new Float32Array(n * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: INK, size: 0.025, transparent: true, opacity: 0.6 }));
  const seed = Array.from({ length: n }, () => Math.random());
  const tick = (t: number) => {
    for (let i = 0; i < n; i++) {
      const k = (t * 0.25 + seed[i]) % 1;
      pos[i * 3] = Math.sin(k * 9 + seed[i] * 6) * 0.06 * k;
      pos[i * 3 + 1] = k * 0.9;
      pos[i * 3 + 2] = Math.cos(k * 7 + seed[i] * 5) * 0.05 * k;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return { pts, tick };
}

function stars(n = 260, r = 30) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, b = Math.random() * 0.9 + 0.05;
    pos.set([Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: INK, size: 0.06, transparent: true, opacity: 0.7 }));
}

function pitbull() {
  // lying down, head on the paws
  const g = group(
    part(new THREE.CapsuleGeometry(0.16, 0.42, 3, 8).rotateZ(Math.PI / 2)),
    at(box(0.2, 0.17, 0.22, {}, 2), 0.42, 0.02, 0),
    at(box(0.1, 0.08, 0.13), 0.55, -0.02, 0),
    at(box(0.03, 0.07, 0.06), 0.38, 0.13, 0.08, 0, 0, -0.5),
    at(box(0.03, 0.07, 0.06), 0.38, 0.13, -0.08, 0, 0, -0.5),
    at(pipe([[-0.36, 0, 0], [-0.5, 0.05, 0.05], [-0.58, 0.02, 0.12]], 0.02), 0, 0, 0),
    at(box(0.32, 0.07, 0.07), 0.4, -0.12, 0.08),
    at(box(0.32, 0.07, 0.07), 0.4, -0.12, -0.08),
    at(box(0.07, 0.07, 0.3), -0.2, -0.12, 0.14),
  );
  return g;
}

// --- 0 · intro --------------------------------------------------------------

function intro(): Scene {
  const knot = part(new THREE.TorusKnotGeometry(1.6, 0.42, 220, 18, 2, 3), { opacity: 0.35 });
  const inner = group(knot);
  const core = ball(0.5, BLUE);
  const root = group(inner, core);
  return {
    root,
    cam: v(0, 0.4, 7),
    look: v(0, 0, 0),
    tick: (t) => { knot.rotation.set(t * 0.12, t * 0.18, 0); },
  };
}

// --- 1 · desk between bed and clothes rails ---------------------------------

function desk(): Scene {
  // The bed takes the room: 1.8 × 2 m, the desk barely 1 × 0.6.
  const bed = group(
    at(box(1.8, 0.3, 2.05), 0, 0.15, 0),
    at(box(1.76, 0.22, 2.0, {}, 3), 0, 0.41, 0),
    at(box(1.8, 0.7, 0.06), 0, 0.5, -1.05),
    at(box(0.6, 0.14, 0.38), -0.42, 0.59, -0.75),
    at(box(0.6, 0.14, 0.38), 0.42, 0.59, -0.75),
    at(box(1.7, 0.06, 1.2, {}, 4), 0, 0.55, 0.3, -0.04, 0, 0),
  );
  bed.position.set(-1.35, 0, -0.6);

  const rail = (x: number, z: number, ry: number) => {
    const g = group(
      at(cyl(0.015, 0.015, 1.7), -0.6, 0.85, 0),
      at(cyl(0.015, 0.015, 1.7), 0.6, 0.85, 0),
      at(cyl(0.015, 0.015, 1.2), 0, 1.7, 0, 0, 0, Math.PI / 2),
      at(box(1.3, 0.03, 0.4), 0, 0.02, 0),
    );
    for (let i = 0; i < 7; i++) {
      const x0 = -0.5 + i * 0.165;
      g.add(at(pipe([[x0 - 0.12, 1.55, 0], [x0, 1.66, 0], [x0 + 0.12, 1.55, 0]], 0.006), 0, 0, 0));
      g.add(at(box(0.27, 0.5 + (i % 3) * 0.18, 0.02, { opacity: 0.45 }), x0, 1.3 - (i % 3) * 0.09, 0, 0, 0.5 - i * 0.08, 0));
    }
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    return g;
  };

  const top = 0.74;
  const table = group(
    at(box(1.0, 0.03, 0.6), 0, top, 0),
    ...[[-0.47, -0.27], [0.47, -0.27], [-0.47, 0.27], [0.47, 0.27]].map(([x, z]) => at(box(0.03, top, 0.03), x, top / 2, z)),
  );
  table.position.set(1.0, 0, 0.2);

  const code = codeLines(0.5, 0.26);
  const monitor = group(
    at(box(0.6, 0.36, 0.03), 0, top + 0.38, 0),
    at(group(code.g), 0, top + 0.38, 0.017),
    at(box(0.04, 0.2, 0.04), 0, top + 0.12, 0),
    at(box(0.22, 0.01, 0.16), 0, top + 0.02, 0),
  );
  monitor.position.set(1.15, 0, 0.05);

  const stand = group(at(box(0.26, 0.012, 0.24), 0, top + 0.1, 0, 0.3, 0, 0), at(box(0.02, 0.1, 0.02), 0, top + 0.05, -0.08));
  const lap = laptop(1.8);
  lap.position.set(0, top + 0.13, 0);
  lap.rotation.x = 0.3;
  const laptopOnStand = group(stand, lap);
  laptopOnStand.position.set(0.68, 0, 0.05);

  const keyboard = at(box(0.36, 0.02, 0.12, {}, 4), 1.1, top + 0.025, 0.33);
  const mouse = at(part(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.5, 1.6)), 1.38, top + 0.03, 0.33);
  const block = at(box(0.21, 0.012, 0.297, { opacity: 0.8 }), 0.66, top + 0.02, 0.36, 0, 0.25, 0);
  const pens = group(
    at(cyl(0.005, 0.005, 0.14, BLUE, 6), 0.8, top + 0.025, 0.38, Math.PI / 2, 0, 0.6),
    at(cyl(0.005, 0.005, 0.14, {}, 6), 0.83, top + 0.025, 0.42, Math.PI / 2, 0, 0.9),
  );

  const chair = group(
    at(cyl(0.22, 0.22, 0.06), 0, 0.47, 0),
    at(cyl(0.02, 0.02, 0.45), 0, 0.23, 0),
    at(box(0.4, 0.02, 0.4), 0, 0.02, 0),
  );
  chair.position.set(1.05, 0, 0.82);

  const me = figure(1);
  me.pose(SIT);
  const meWrap = group(me.root);
  meWrap.position.set(1.08, 0, 0.88);
  meWrap.rotation.y = Math.PI;

  const root = group(bed, rail(2.0, -0.6, -Math.PI / 2), rail(-0.2, -1.6, 0), table, monitor, laptopOnStand, keyboard, mouse, block, pens, chair, meWrap);
  return {
    root,
    cam: v(-1.2, 2.6, 3.6),
    look: v(0.6, 0.7, 0),
    tick: (t) => {
      code.tick(t);
      // typing, hunched in
      const k = Math.sin(t * 14) * 0.06;
      me.pose({ ...SIT, lean: 0.28 + Math.sin(t * 0.6) * 0.03, head: 0.15, la: [0.5, 0.15, 1.2 + k], ra: [0.5, 0.15, 1.2 - k] });
    },
  };
}

// --- 2 · when: commits per hour as a clock ----------------------------------

export type Hours = { hours: number[]; peak: number } | null;

function clock(): Scene & { setHours: (h: Hours) => void } {
  const ring = part(new THREE.TorusGeometry(2.2, 0.01, 4, 96), { opacity: 0.5 });
  ring.rotation.x = Math.PI / 2;
  const bars: THREE.Group[] = [];
  const barRoot = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const b = box(0.18, 1, 0.18);
    b.position.set(Math.sin(a) * 2.2, 0.5, -Math.cos(a) * 2.2);
    b.rotation.y = -a;
    const w = group(b);
    barRoot.add(w);
    bars.push(w);
  }
  const pointer = group(at(box(0.04, 0.04, 1.9, BLUE), 0, 0.05, -0.95));
  const hand = group(pointer);
  const center = cyl(0.12, 0.12, 0.1, BLUE);
  const root = group(ring, barRoot, hand, center);
  let heights = Array(24).fill(0.2);
  const setHours = (h: Hours) => {
    if (!h) return;
    const max = Math.max(...h.hours, 1);
    heights = h.hours.map((n) => 0.1 + (n / max) * 2.2);
  };
  return {
    root,
    cam: v(0, 4.2, 5.4),
    look: v(0, 0.6, 0),
    setHours,
    tick: (t, f) => {
      bars.forEach((b, i) => {
        b.scale.y = heights[i] * (0.94 + 0.06 * Math.sin(t * 2 + i));
      });
      // the hand runs through the day while you scroll through the scene
      pointer.rotation.y = -f * Math.PI * 2;
    },
  };
}

// --- 3 · balcony: laptop, Red Bull, cigarette -------------------------------

function balcony(): Scene {
  const floor = at(box(3.4, 0.12, 1.6, {}, 2), 0, -0.06, 0);
  const rail = group(
    at(box(3.4, 0.05, 0.05), 0, 1.0, 0.78),
    ...Array.from({ length: 18 }, (_, i) => at(box(0.02, 1.0, 0.02, { opacity: 0.4 }), -1.6 + i * 0.19, 0.5, 0.78)),
  );
  const wall = group(at(box(3.4, 2.6, 0.08), 0, 1.3, -0.82), at(box(0.9, 2.1, 0.1, { opacity: 0.35 }), -0.9, 1.05, -0.78));
  const chair = group(
    at(box(0.5, 0.04, 0.45), 0, 0.42, 0),
    at(box(0.5, 0.5, 0.04), 0, 0.68, -0.22, -0.2, 0, 0),
    ...[[-0.23, -0.2], [0.23, -0.2], [-0.23, 0.2], [0.23, 0.2]].map(([x, z]) => at(box(0.025, 0.42, 0.025), x, 0.21, z)),
  );
  chair.position.set(0.2, 0, -0.1);
  const table = group(at(cyl(0.28, 0.28, 0.03), 0, 0.55, 0), at(cyl(0.02, 0.02, 0.55), 0, 0.27, 0));
  table.position.set(0.9, 0, 0.15);
  const lap = laptop(1.9);
  lap.position.set(0.85, 0.575, 0.15);
  lap.rotation.y = -Math.PI / 2 - 0.3;
  const can = group(cyl(0.033, 0.033, 0.168), at(cyl(0.034, 0.034, 0.03, BLUE), 0, 0.03, 0));
  can.position.set(1.05, 0.655, 0.0);

  const me = figure(1);
  const s = smoke();
  const cig = group(at(cyl(0.004, 0.004, 0.08, { opacity: 0.9 }, 6), 0, 0, 0, 0, 0, Math.PI / 2), at(s.pts, 0.04, 0, 0));
  const meWrap = group(me.root);
  meWrap.position.set(0.2, 0, -0.05);
  meWrap.rotation.y = 0.6;
  const sky = stars();
  const root = group(floor, rail, wall, chair, table, lap, can, meWrap, sky);
  // the cigarette rides in the right hand; easier to place it in world space each frame
  root.add(cig);
  const hand = new THREE.Vector3();
  return {
    root,
    cam: v(2.6, 1.7, 3.2),
    look: v(0.4, 0.8, 0),
    tick: (t) => {
      const drag = Math.max(0, Math.sin(t * 0.5)) ** 8; // now and then a drag
      me.pose({ ...SIT, lean: -0.15, head: -0.1 - drag * 0.1, ra: [0.2 + drag * 1.6, 0.25, 0.4 + drag * 1.6], la: [0.6, 0.1, 0.9] });
      s.tick(t);
      me.root.updateMatrixWorld(true);
      me.hands.r.getWorldPosition(hand);
      root.worldToLocal(hand);
      cig.position.copy(hand);
    },
  };
}

// --- 4 · music ----------------------------------------------------------------

function music(): Scene {
  const me = figure(1);
  const phones = group(at(pipe([[-0.13, 0, 0], [-0.1, 0.13, 0], [0, 0.17, 0], [0.1, 0.13, 0], [0.13, 0, 0]], 0.012, BLUE), 0, 0, 0), at(cyl(0.05, 0.05, 0.04, BLUE), -0.13, 0, 0, 0, 0, Math.PI / 2), at(cyl(0.05, 0.05, 0.04, BLUE), 0.13, 0, 0, 0, 0, Math.PI / 2));
  phones.position.y = 0.14;
  me.neck.add(phones);
  const meWrap = group(me.root);
  const rings: THREE.Group[] = [];
  const eq = new THREE.Group();
  for (let r = 0; r < 3; r++) {
    const ring = new THREE.Group();
    const n = 32 + r * 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const b = box(0.05, 1, 0.05, r === 1 ? BLUE : { opacity: 0.4 });
      b.position.set(Math.sin(a) * (1.4 + r * 0.7), 0, Math.cos(a) * (1.4 + r * 0.7));
      ring.add(b);
    }
    eq.add(ring);
    rings.push(ring);
  }
  const root = group(meWrap, eq);
  return {
    root,
    cam: v(0, 1.6, 4.6),
    look: v(0, 1.1, 0),
    tick: (t) => {
      const beat = Math.abs(Math.sin(t * Math.PI * 1.15)); // ~138 bpm nod
      me.pose({ head: 0.25 * beat, lean: 0.05 * beat, la: [0.2, 0.2, 0.6 + beat * 0.3], ra: [0.2, 0.2, 0.6 + beat * 0.3], y: 0.95 - beat * 0.02 });
      rings.forEach((ring, r) => {
        ring.rotation.y = t * (0.1 + r * 0.05) * (r % 2 ? -1 : 1);
        ring.children.forEach((b, i) => {
          const h = 0.1 + Math.abs(Math.sin(t * 3 + i * 0.6 + r)) * (0.9 - r * 0.2) * (0.5 + beat * 0.5);
          b.scale.y = h;
          b.position.y = h / 2;
        });
      });
    },
  };
}

// --- 5 · couch, feet up, the dog ------------------------------------------

function couch(): Scene {
  const sofa = group(
    at(box(2.2, 0.42, 0.9), 0, 0.21, 0),
    at(box(2.2, 0.55, 0.22), 0, 0.68, -0.34),
    at(box(0.2, 0.3, 0.9), -1.0, 0.57, 0),
    at(box(0.2, 0.3, 0.9), 1.0, 0.57, 0),
    at(box(0.88, 0.12, 0.7, {}, 2), -0.46, 0.48, 0.06),
    at(box(0.88, 0.12, 0.7, {}, 2), 0.46, 0.48, 0.06),
  );
  const table = group(at(box(1.1, 0.04, 0.6), 0, 0.42, 0), ...[[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].map(([x, z]) => at(box(0.04, 0.42, 0.04), x, 0.21, z)));
  table.position.set(-0.3, 0, 1.05);
  const me = figure(1);
  const lap = laptop(1.9);
  const meWrap = group(me.root);
  meWrap.position.set(-0.4, 0.12, 0.05);
  const lapWrap = group(lap);
  lapWrap.position.set(-0.4, 0.78, 0.42);
  lapWrap.rotation.x = -0.25;
  const dog = pitbull();
  const dogInner = group(dog);
  const dogWrap = group(dogInner);
  dogWrap.position.set(0.5, 0.72, 0.02);
  dogWrap.rotation.y = Math.PI;
  const root = group(sofa, table, meWrap, lapWrap, dogWrap);
  return {
    root,
    cam: v(1.6, 1.8, 3.6),
    look: v(-0.1, 0.6, 0.4),
    tick: (t) => {
      // leaning back, legs stretched out onto the table
      me.pose({ lean: -0.45, head: 0.35, y: 0.55, ll: [1.35, 0.05, 0.05], rl: [1.38, 0.12, 0.05], la: [0.7, 0.2, 0.9], ra: [0.7, 0.2, 0.9 + Math.sin(t * 9) * 0.04] });
      dogInner.scale.set(1, 1 + Math.sin(t * 1.4) * 0.04, 1 + Math.sin(t * 1.4) * 0.04); // breathing
    },
  };
}

// --- 6 · what I build: one shape per project ------------------------------

function builds(): Scene {
  const shapes = [
    new THREE.IcosahedronGeometry(0.55, 1),
    new THREE.OctahedronGeometry(0.55, 1),
    new THREE.TorusGeometry(0.42, 0.14, 8, 24),
    new THREE.DodecahedronGeometry(0.5, 0),
    new THREE.TetrahedronGeometry(0.6, 1),
    new THREE.BoxGeometry(0.7, 0.7, 0.7, 3, 3, 3),
  ];
  const spin = new THREE.Group();
  const items: THREE.Object3D[] = [];
  shapes.forEach((g, i) => {
    const a = (i / shapes.length) * Math.PI * 2;
    const p = part(g, i === 0 ? BLUE : { opacity: 0.55 });
    p.position.set(Math.sin(a) * 2.4, Math.sin(i * 2.1) * 0.4, Math.cos(a) * 2.4);
    spin.add(p);
    items.push(p);
  });
  const root = group(group(spin));
  return {
    root,
    cam: v(0, 1.2, 6),
    look: v(2.2, 0, 0),
    tick: (t, f) => {
      spin.rotation.y = f * Math.PI * 2 + t * 0.05;
      items.forEach((p, i) => p.rotation.set(t * 0.3 + i, t * 0.4, 0));
    },
  };
}

// --- 7 · my son and me, dancing ---------------------------------------------

function son(): Scene {
  const me = figure(1);
  const kid = figure(0.55);
  const meWrap = group(me.root);
  meWrap.position.set(-0.45, 0, 0);
  meWrap.rotation.y = 0.5;
  const kidWrap = group(kid.root);
  kidWrap.position.set(0.45, 0, 0.15);
  kidWrap.rotation.y = -0.6;
  const ball_ = ball(0.12, BLUE);
  const ballWrap = group(group(ball_));
  ballWrap.position.set(0.0, 0, 0.7);
  const floor = part(new THREE.RingGeometry(2.1, 2.2, 48, 1).rotateX(-Math.PI / 2), { opacity: 0.3 });
  const root = group(floor, meWrap, kidWrap, ballWrap);
  return {
    root,
    cam: v(0, 1.4, 4),
    look: v(-0.9, 0.8, 0),
    tick: (t) => {
      const b = Math.sin(t * 4), c = Math.cos(t * 4);
      me.pose({ lean: 0.05 * b, turn: 0.3 * b, head: 0.1 * c, y: 0.93 + 0.03 * Math.abs(b), la: [1.0 + 0.6 * b, 0.6, 0.9], ra: [1.0 - 0.6 * b, 0.6, 0.9], ll: [0.15 * b, 0.05, 0.2 * Math.max(0, b)], rl: [-0.15 * b, 0.05, 0.2 * Math.max(0, -b)] });
      // the little one jumps
      const j = Math.abs(Math.sin(t * 5));
      kid.pose({ y: 0.95 + j * 0.25, la: [2.6, 0.3, 0.2], ra: [2.6, 0.3, 0.2], ll: [0.4 * (1 - j), 0, 0.8 * (1 - j)], rl: [0.4 * (1 - j), 0, 0.8 * (1 - j)] });
      ball_.parent!.position.set(Math.sin(t * 1.3) * 0.5, 0.12 + Math.abs(Math.sin(t * 3)) * 0.4, 0);
    },
  };
}

// --- 8 · end ----------------------------------------------------------------

function outro(): Scene {
  const me = figure(1);
  const meWrap = group(me.root);
  const desk_ = group(at(box(1.0, 0.03, 0.6), 0, 0.74, 0), at(box(0.6, 0.36, 0.03), 0, 1.12, -0.2));
  desk_.position.set(1.2, 0, -0.4);
  const root = group(meWrap, desk_);
  return {
    root,
    cam: v(0, 1.3, 3.6),
    look: v(-0.9, 1.0, 0),
    tick: (t) => {
      const w = Math.sin(t * 6);
      me.pose({ ra: [2.7, 0.3 + w * 0.3, 0.3], la: [0.1, 0.1, 0.2], head: 0.05 });
    },
  };
}

export function buildScenes() {
  const c = clock();
  const list: Scene[] = [intro(), desk(), c, balcony(), music(), couch(), builds(), son(), outro()];
  return { list, setHours: c.setHours };
}
