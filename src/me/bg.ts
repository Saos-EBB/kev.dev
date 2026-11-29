// The living background of /mockup: sky bands, a sun/halo with rings, curled
// clouds with contour lines, smoke tendrils in two inks, and wave bands whose
// crests curl over into foam claws, lined inside like the moodboard prints.
// All SVG, drawn once; motion is transform-only (CSS loops + scroll parallax).
// Colors come from the look's tokens, so it follows the colorway switch.
import "./bg.css";
import gsap from "gsap";

const W = 1600; // one tile; layers are two tiles wide and loop by -50%

// --- waves -------------------------------------------------------------------
// One crest per period: rise, overhang into a hook, drop into the trough.
function waveTop(period: number, h: number, base: number, phase: number) {
  let d = "";
  for (let x0 = -period + phase; x0 < 2 * W + period; x0 += period) {
    const P = period;
    d +=
      (d ? "" : `M${x0},${base} `) +
      `C${x0 + 0.25 * P},${base} ${x0 + 0.3 * P},${base - h} ${x0 + 0.55 * P},${base - h} ` +
      `C${x0 + 0.78 * P},${base - h} ${x0 + 0.8 * P},${base - 0.55 * h} ${x0 + 0.68 * P},${base - 0.5 * h} ` +
      `C${x0 + 0.62 * P},${base - 0.45 * h} ${x0 + 0.72 * P},${base - 0.12 * h} ${x0 + P},${base} `;
  }
  return d;
}

// foam claws along each crest: small teardrops fanning out of the hook
function claws(period: number, h: number, base: number, phase: number) {
  let d = "";
  for (let x0 = -period + phase; x0 < 2 * W + period; x0 += period) {
    const cx = x0 + 0.7 * period, cy = base - 0.92 * h;
    for (let k = 0; k < 6; k++) {
      const a = -0.4 + k * 0.32, len = h * (0.16 + 0.05 * (k % 3));
      const tx = cx + Math.cos(a) * len, ty = cy - Math.sin(a) * len * 0.6 + k * 2;
      d += `M${cx + k * 4},${cy + 2} Q${tx},${ty - len * 0.3} ${tx + 3},${ty} Q${tx - 4},${ty + 6} ${cx + k * 4 + 6},${cy + 6} Z `;
    }
  }
  return d;
}

function waveBand(i: number, base: number, period: number, h: number, phase: number) {
  const top = waveTop(period, h, base, phase);
  const body = `${top} L${2 * W + period},900 L${-period},900 Z`;
  // lines inside the water: the crest line, shifted down again and again
  const lines = Array.from({ length: 9 }, (_, k) => `<path d="${top}" transform="translate(${k * 6},${14 + k * 15})"/>`).join("");
  return `<g class="wave wave-${i}">
    <clipPath id="wclip-${i}"><path d="${body}"/></clipPath>
    <path class="wave-body" d="${body}"/>
    <g class="wave-lines" clip-path="url(#wclip-${i})">${lines}</g>
    <path class="wave-foam" d="${top}"/>
    <path class="wave-claws" d="${claws(period, h, base, phase)}"/>
  </g>`;
}

// --- clouds ------------------------------------------------------------------
// A bank of three stacked rows of scallops (wider and lower each row), a spiral
// at both ends of the top row, contour lines inside every bump.
function cloud(x: number, y: number, w: number, seed: number) {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const row = (rx: number, ry: number, rw: number, n: number) => {
    const step = rw / n;
    let top = `M${rx},${ry}`, lines = "";
    for (let k = 0; k < n; k++) {
      const x0 = rx + k * step, x1 = x0 + step;
      const r = step * (0.55 + rnd() * 0.25); // > half the step: a real bump
      top += ` A${r},${r} 0 0 1 ${x1},${ry}`;
      // contours: smaller arcs inside the bump
      for (const f of [0.68, 0.4]) {
        const a = x0 + step * (1 - f) / 2, b = x1 - step * (1 - f) / 2;
        lines += `M${a},${ry} A${r * f},${r * f} 0 0 1 ${b},${ry} `;
      }
    }
    return { body: `${top} L${rx + rw},${ry + step * 0.5} L${rx},${ry + step * 0.5} Z`, lines, step };
  };
  const spiral = (cx: number, cy: number, dir: number, size: number) => {
    let d = `M${cx},${cy}`;
    for (let t = 0; t < 2.8 * Math.PI; t += 0.3) {
      const rr = size * (0.15 + t * 0.09);
      d += ` L${cx + dir * Math.cos(t) * rr},${cy - Math.sin(t) * rr}`;
    }
    return d;
  };
  const rows = [row(x + w * 0.22, y, w * 0.56, 3), row(x + w * 0.08, y + w * 0.13, w * 0.84, 5), row(x, y + w * 0.25, w, 7)];
  const st = rows[0].step;
  return `<g class="cloud">
    ${rows.map((r) => `<path class="cloud-body" d="${r.body}"/><path class="cloud-line" d="${r.lines}"/>`).join("")}
    <path class="cloud-curl" d="${spiral(x + w * 0.22 - st * 0.35, y - st * 0.1, -1, st * 0.5)}"/>
    <path class="cloud-curl" d="${spiral(x + w * 0.78 + st * 0.35, y - st * 0.1, 1, st * 0.5)}"/>
  </g>`;
}

// --- smoke -------------------------------------------------------------------
function tendril(seed: number, x: number, y: number, len: number) {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  let d = `M${x},${y}`, cx = x, cy = y;
  for (let k = 0; k < 6; k++) {
    const nx = cx + (rnd() - 0.3) * len, ny = cy - len * (0.4 + rnd() * 0.5);
    d += ` S${cx + (rnd() - 0.5) * len * 1.4},${(cy + ny) / 2} ${nx},${ny}`;
    cx = nx; cy = ny;
  }
  return d;
}

export function mountBackground() {
  const sky = `
    <svg class="bg-layer bg-sky" viewBox="0 0 ${W} 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      ${[0, 1, 2, 3].map((k) => `<rect class="sky-band sky-${k}" x="0" y="${k * 150}" width="${W}" height="${k === 3 ? 450 : 150}"/>`).join("")}
    </svg>`;
  const sun = `
    <svg class="bg-layer bg-sun" viewBox="0 0 ${W} 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g transform="translate(1180,330)">
        ${Array.from({ length: 36 }, (_, k) => `<line class="sun-ray" x1="0" y1="-290" x2="0" y2="-460" transform="rotate(${k * 10})"/>`).join("")}
        <circle class="sun-disc" r="260"/>
        ${[236, 208, 180].map((r) => `<circle class="sun-ring" r="${r}"/>`).join("")}
      </g>
    </svg>`;
  const clouds = `
    <svg class="bg-layer bg-clouds" viewBox="0 0 ${2 * W} 900" preserveAspectRatio="xMinYMid slice" aria-hidden="true">
      ${[0, W].map((o) => cloud(40 + o, 110, 620, 7) + cloud(820 + o, 300, 520, 13) + cloud(1250 + o, 60, 380, 29)).join("")}
    </svg>`;
  const smoke = `
    <svg class="bg-layer bg-smoke" viewBox="0 0 ${W} 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      ${[3, 11, 17, 29, 41, 53].map((seed, k) => `<path class="smoke smoke-${k % 2 ? "b" : "a"}" style="--d:${8 + k * 2}s;--w:${10 + (k % 3) * 8}px" d="${tendril(seed, 80 + k * 280, 900, 160)}"/>`).join("")}
    </svg>`;
  const waves = `
    <svg class="bg-layer bg-waves" viewBox="0 0 ${2 * W} 900" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      ${waveBand(0, 560, 520, 150, 0)}
      ${waveBand(1, 660, 420, 170, 140)}
      ${waveBand(2, 780, 600, 220, 60)}
    </svg>`;
  const bg = document.createElement("div");
  bg.className = "bg";
  bg.innerHTML = sky + sun + clouds + smoke + waves;
  document.body.prepend(bg);

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // scroll: the sun sets, clouds drift up, the sea rises towards the end
  const st = { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 1 };
  gsap.to(bg.querySelector(".bg-sun"), { yPercent: 30, ease: "none", scrollTrigger: st });
  gsap.to(bg.querySelector(".bg-clouds"), { yPercent: -18, ease: "none", scrollTrigger: st });
  gsap.fromTo(bg.querySelector(".bg-waves"), { yPercent: 38 }, { yPercent: 0, ease: "none", scrollTrigger: st });
  gsap.fromTo(bg.querySelector(".bg-smoke"), { yPercent: 20, opacity: 0.4 }, { yPercent: -30, opacity: 0.9, ease: "none", scrollTrigger: st });
}
