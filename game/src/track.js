// The Dustline circuit: a closed Catmull-Rom loop through the control points,
// resampled to even spacing so lap progress, curvature and the racing line are
// all cheap lookups by sample index.
import { TRACK } from './config.js';
import { mulberry32 } from './random.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

function resample(points, count) {
  // Walk the spline in small steps, then re-pick evenly spaced points.
  const dense = [];
  const n = points.length;
  const steps = 24;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let s = 0; s < steps; s++) dense.push(catmullRom(p0, p1, p2, p3, s / steps));
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[dense.length];
  const out = [];
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total;
    let lo = 0;
    let hi = dense.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const i = Math.max(1, lo);
    const a = dense[i - 1];
    const b = dense[i % dense.length];
    const seg = cum[i] - cum[i - 1] || 1;
    const f = (target - cum[i - 1]) / seg;
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return { points: out, length: total };
}

function buildTrack() {
  const { points, length } = resample(TRACK.points, TRACK.samples);
  const n = points.length;
  // Heading and curvature at each sample, from its neighbours.
  const heading = new Float64Array(n);
  const curve = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = points[(i - 1 + n) % n];
    const b = points[(i + 1) % n];
    heading[i] = Math.atan2(b[1] - a[1], b[0] - a[0]);
    let d = heading[(i + 1) % n] - heading[(i - 1 + n) % n];
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    curve[i] = d;
  }
  // The sharpest bend, for the BRAKE! warning and the hairpin kerbs.
  let hairpin = 0;
  let hairpinCurve = 0;
  for (let i = 0; i < n; i++) {
    const c = Math.abs(curve[i]);
    if (c > hairpinCurve) {
      hairpinCurve = c;
      hairpin = i;
    }
  }
  return { points, length, heading, curve, n, hairpin, hairpinCurve };
}

export const track = buildTrack();

// Decorations seeded once, so every run of the same seed looks the same:
// acacia trees, rocks and tyre stacks kept clear of the asphalt.
function buildDecor(seed) {
  const rng = mulberry32(seed);
  const trees = [];
  const rocks = [];
  const stacks = [];
  let guard = 0;
  while (trees.length < 90 && guard++ < 4000) {
    const x = 120 + rng() * 2600;
    const y = 120 + rng() * 1560;
    if (nearest(x, y).lateral > TRACK.halfWidth + 90) {
      trees.push({ x, y, r: 16 + rng() * 14, shade: rng() });
    }
  }
  guard = 0;
  while (rocks.length < 60 && guard++ < 4000) {
    const x = 120 + rng() * 2600;
    const y = 120 + rng() * 1560;
    if (nearest(x, y).lateral > TRACK.halfWidth + 70) {
      rocks.push({ x, y, r: 6 + rng() * 12, rot: rng() * Math.PI });
    }
  }
  // Tyre stacks guard the outside of the three sharpest bends.
  const sharp = [];
  for (let i = 0; i < track.n; i++) sharp.push(i);
  sharp.sort((a, b) => Math.abs(track.curve[b]) - Math.abs(track.curve[a]));
  const picked = sharp.slice(0, 3);
  for (const idx of picked) {
    for (let k = -2; k <= 2; k++) {
      const j = (idx + k * 6 + track.n) % track.n;
      const [cx, cy] = track.points[j];
      const side = track.curve[idx] > 0 ? 1 : -1;
      const nx = Math.cos(track.heading[j] + Math.PI / 2) * side;
      const ny = Math.sin(track.heading[j] + Math.PI / 2) * side;
      stacks.push({ x: cx + nx * (TRACK.halfWidth + 26), y: cy + ny * (TRACK.halfWidth + 26) });
    }
  }
  return { trees, rocks, stacks };
}

export const decor = buildDecor(20261202);

/** Nearest centreline sample to (x, y): index, distance along, lateral offset. */
export function nearest(x, y, hint = -1) {
  const n = track.n;
  let best = hint >= 0 ? hint : 0;
  let bestD = Infinity;
  const scan = (i) => {
    const p = track.points[i];
    const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  };
  if (hint >= 0) {
    // The car moves a little each step: search a window around the last hit.
    for (let k = -40; k <= 40; k++) scan((hint + k + n) % n);
  } else {
    for (let i = 0; i < n; i += 2) scan(i);
    // Refine around the coarse winner.
    const c = best;
    for (let k = -2; k <= 2; k++) scan((c + k + n) % n);
  }
  const p = track.points[best];
  const h = track.heading[best];
  const dx = x - p[0];
  const dy = y - p[1];
  const lateral = -dx * Math.sin(h) + dy * Math.cos(h);
  return { index: best, s: (best / n) * track.length, lateral, dist: Math.sqrt(bestD) };
}

/** A point on the racing line `ahead` samples past index i, offset sideways. */
export function linePoint(i, ahead, lateral) {
  const j = (((i + ahead) % track.n) + track.n) % track.n;
  const p = track.points[j];
  const h = track.heading[j];
  return {
    x: p[0] - Math.sin(h) * lateral,
    y: p[1] + Math.cos(h) * lateral,
    heading: h,
  };
}

/** How sharply the track bends `ahead` samples past index i (signed). */
export function bendAhead(i, ahead) {
  let sum = 0;
  for (let k = 0; k < ahead; k++) sum += track.curve[(i + k) % track.n];
  return sum;
}

/** Grid slot for a car: behind the start line, staggered two by two. */
export function gridSlot(position) {
  const row = Math.floor(position / 2);
  const side = position % 2 === 0 ? -1 : 1;
  const back = 70 + row * 62;
  const j = ((-Math.round(back / (track.length / track.n)) % track.n) + track.n) % track.n;
  const p = track.points[j];
  const h = track.heading[j];
  return {
    x: p[0] - Math.sin(h) * side * 26,
    y: p[1] + Math.cos(h) * side * 26,
    angle: h,
  };
}
