/** A chameleon as a surface: where its skin is, where its scales sit, and the branch that it holds. x runs to the snout, y up, z towards the visitor. */
import { linksOf, meshOf, flip, slopeOf, type Links, type Surface } from './skin';

type V3 = [number, number, number];

// ---------------------------------------------------------------- the branch

const BRANCH_RADIUS = 0.118;
/** The middle of the branch and how thick it is, at x */
export function branchAt(x: number): [y: number, z: number, radius: number] {
  const far = Math.max(0, Math.abs(x - 0.2) - 2.6);
  return [-0.97 + 0.075 * x + 0.022 * Math.sin(2.1 * x + 0.6) - 0.05 * far * far, 0.03 * Math.sin(1.4 * x), BRANCH_RADIUS * (1 - 0.035 * x + 0.05 * Math.sin(3.7 * x + 1)) * Math.max(0.12, 1 - 0.25 * far)];
}

// ---------------------------------------------------------------- trunk and head

/** x, back, belly, half width, and how much the cross-section narrows towards the back */
const PROFILE: number[][] = [
  [-1.62, -0.010, -0.215, 0.100, 0.1],
  [-1.35, 0.055, -0.245, 0.122, 0.2],
  [-1.12, 0.185, -0.290, 0.165, 0.3],
  [-0.86, 0.345, -0.375, 0.222, 0.4],
  [-0.52, 0.500, -0.470, 0.270, 0.45],
  [-0.12, 0.575, -0.520, 0.290, 0.45],
  [0.28, 0.555, -0.500, 0.280, 0.42],
  [0.60, 0.470, -0.430, 0.248, 0.36],
  [0.82, 0.385, -0.350, 0.205, 0.28],
  [0.98, 0.350, -0.300, 0.180, 0.2],
  [1.055, 0.455, -0.300, 0.172, 0.3],
  [1.12, 0.620, -0.315, 0.184, 0.56],
  [1.20, 0.632, -0.325, 0.192, 0.56],
  [1.32, 0.535, -0.315, 0.196, 0.32],
  [1.46, 0.420, -0.285, 0.190, 0.10],
  [1.60, 0.335, -0.245, 0.168, 0.02],
  [1.74, 0.270, -0.205, 0.134, -0.02],
  [1.86, 0.222, -0.165, 0.100, -0.02],
  [1.95, 0.160, -0.118, 0.064, 0],
  [2.01, 0.060, -0.030, 0.024, 0],
];
const STEPS = 400;
const [FROM, TO] = [PROFILE[0][0], PROFILE[PROFILE.length - 1][0]];
/** The profile as a smooth curve through the rows (monotone cubic), looked up in a table */
const TABLE = [1, 2, 3, 4].map((col) => {
  const n = PROFILE.length;
  const x = PROFILE.map((r) => r[0]);
  const y = PROFILE.map((r) => r[col]);
  const s = x.slice(1).map((v, i) => (y[i + 1] - y[i]) / (v - x[i]));
  const m = x.map((_, i) => (i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i])));
  return Float64Array.from({ length: STEPS + 2 }, (_, k) => {
    const v = FROM + ((TO - FROM) * Math.min(k, STEPS)) / STEPS;
    let i = 0;
    while (i < n - 2 && v > x[i + 1]) i++;
    const w = x[i + 1] - x[i];
    const t = (v - x[i]) / w;
    return y[i] * (1 + 2 * t) * (1 - t) ** 2 + m[i] * w * t * (1 - t) ** 2 + y[i + 1] * t * t * (3 - 2 * t) + m[i + 1] * w * t * t * (t - 1);
  });
});
const profile = (col: number, x: number) => {
  const t = (Math.max(FROM, Math.min(TO, x)) - FROM) * (STEPS / (TO - FROM));
  const i = Math.floor(t);
  return TABLE[col][i] + (t - i) * (TABLE[col][i + 1] - TABLE[col][i]);
};
/** The heights of the lines along the back and the belly */
const backAt = (x: number) => profile(0, x);
const bellyAt = (x: number) => profile(1, x);

function trunk(x: number, y: number, z: number): number {
  const [top, low, wide, keel] = [profile(0, x), profile(1, x), profile(2, x), profile(3, x)];
  const [c, h] = [(top + low) / 2, (top - low) / 2];
  const t = (y - c) / h;
  const w = wide * (1 - keel * Math.max(0, Math.min(1.1, t)) ** 1.5) * (1 - 0.14 * Math.max(0, Math.min(1.1, -t)) ** 2);
  const q = z / w;
  const r = Math.hypot(t, q);
  // Where the outline is steep, as behind the casque, the skin is nearer than it is straight up
  const edge = t > 0 ? 0 : 1;
  const steep = t * ((profile(edge, x + 0.01) - profile(edge, x - 0.01)) / 0.02);
  const d = r < 1e-6 ? -Math.min(h, w) : ((r - 1) * r) / Math.hypot(t / h, q / w, (steep * t) / h);
  // Folds of skin over the ribs, and across the nape
  const fold = Math.max(0, 1 - ((x + 0.15) / 0.85) ** 2) * Math.max(0, 1 - ((t - 0.05) / 0.85) ** 2) * 0.0085 * Math.sin(19 * x + 2.6 * t * t);
  const nape = Math.max(0, 1 - ((x - 0.88) / 0.17) ** 2) * 0.010 * Math.cos(46 * (x - 0.05 * t));
  return Math.max(d + fold + nape, x - TO, FROM - x) * 0.94;
}

const cone = (x: number, y: number, z: number, a: V3, b: V3, ra: number, rb: number) => {
  const [vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy + (z - a[2]) * vz) / (vx * vx + vy * vy + vz * vz)));
  return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy, z - a[2] - t * vz) - (ra + t * (rb - ra));
};
const join = (a: number, b: number, k: number) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** The middle of an eye’s ball, and how far out its turret reaches */
export const EYE = { at: [1.50, 0.122, 0.128] as V3, radius: 0.152 };
/** The raised edge from the nostril over the eye to the tip of the casque */
const RIDGE: V3[] = [[1.94, 0.135, 0.046], [1.80, 0.232, 0.096], [1.66, 0.292, 0.140], [1.50, 0.340, 0.168], [1.36, 0.415, 0.158], [1.24, 0.520, 0.112], [1.14, 0.605, 0.036]];
/** The mouth, from the tip of the snout back below the eye and up to its corner */
const MOUTH: V3[] = [[1.995, -0.010, 0.020], [1.92, -0.040, 0.070], [1.80, -0.068, 0.118], [1.66, -0.092, 0.156], [1.52, -0.106, 0.184], [1.38, -0.112, 0.196], [1.28, -0.104, 0.200], [1.215, -0.082, 0.200]];

const lift = ([x, y, z]: V3): V3 => [x, y + 0.036, z - 0.008];

function headParts(d: number, x: number, y: number, z: number): number {
  // Cheek, with its strong muscle, and the sag of the throat
  d = join(d, cone(x, y, z, [1.215, -0.02, 0.105], [1.215, 0.190, 0.092], 0.108, 0.092), 0.09);
  d = join(d, cone(x, y, z, [1.34, -0.165, 0.095], [1.68, -0.140, 0.062], 0.096, 0.062), 0.06);
  for (let i = 1; i < RIDGE.length; i++) d = join(d, cone(x, y, z, RIDGE[i - 1], RIDGE[i], 0.026, 0.026), 0.055);
  // The upper lip stands out over the lower jaw
  for (let i = 1; i < MOUTH.length - 1; i++) d = join(d, cone(x, y, z, lift(MOUTH[i - 1]), lift(MOUTH[i]), 0.028, 0.028), 0.03);
  // A fold of skin lies round the turret
  const [ex, ey, ez] = [x - EYE.at[0], y - EYE.at[1], z - EYE.at[2]];
  const e = Math.hypot(ex, ey, ez);
  const ring = Math.hypot(Math.hypot(ex, ey) - EYE.radius * 1.04, ez - 0.030) - 0.020;
  return join(join(d, ring, 0.05), e - EYE.radius, 0.014);
}

// ---------------------------------------------------------------- legs and feet

interface Limb { bones: [V3, V3, number, number][]; low: V3; high: V3 }
/** A leg from the body to a foot that holds the branch at `grip`. Each foot is a pair of tongs, with toes on both sides of the branch. */
function limb(side: number, hip: V3, knee: V3, grip: number, thick: number, toes: [near: number, far: number]): Limb {
  const [by, bz, br] = branchAt(grip);
  const ankle: V3 = [grip - 0.015, by + br + 0.085, bz + side * 0.035];
  const s = (p: V3): V3 => [p[0], p[1], p[2] * side];
  const bones: Limb['bones'] = [[s(hip), s(knee), thick, thick * 0.70], [s(knee), ankle, thick * 0.70, thick * 0.54], [ankle, [grip + 0.02, by + br + 0.035, bz], thick * 0.56, thick * 0.56]];
  toes.forEach((many, k) => {
    const out = k ? -side : side;
    for (let i = 0; i < many; i++) {
      const along = grip + 0.025 + (i - (many - 1) / 2) * 0.053;
      const r = 0.033 - 0.002 * i;
      const arc = [0.35, 0.95, 1.55, 2.10].map((a): V3 => [along + (i - (many - 1) / 2) * 0.008 * a, by + (br + r * 0.86) * Math.cos(a), bz + out * (br + r * 0.86) * Math.sin(a)]);
      bones.push([[grip + 0.015, by + br + 0.045, bz], arc[0], 0.045, r * 1.05], [arc[0], arc[1], r * 1.05, r], [arc[1], arc[2], r, r * 0.92], [arc[2], arc[3], r * 0.92, r * 0.72]);
    }
  });
  const pad = 0.16;
  const all = bones.flatMap(([a, b]) => [a, b]);
  return { bones, low: [0, 1, 2].map((i) => Math.min(...all.map((p) => p[i])) - pad) as V3, high: [0, 1, 2].map((i) => Math.max(...all.map((p) => p[i])) + pad) as V3 };
}
const LIMBS: Limb[] = [
  limb(1, [0.74, -0.16, 0.150], [0.42, -0.475, 0.340], 0.78, 0.098, [2, 3]),
  limb(-1, [0.74, -0.16, 0.150], [0.66, -0.500, 0.330], 1.16, 0.098, [2, 3]),
  limb(1, [-0.90, -0.15, 0.120], [-0.50, -0.450, 0.345], -0.84, 0.112, [3, 2]),
  limb(-1, [-0.90, -0.15, 0.120], [-0.80, -0.520, 0.330], -0.32, 0.112, [3, 2]),
];
/** Where the claws sit: the tip of each toe and the way it points */
export const CLAWS: { at: V3; way: V3 }[] = LIMBS.flatMap(({ bones }) =>
  bones.slice(3).filter((_, i) => i % 4 === 3).map(([a, b]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    return { at: b, way: [0, 1, 2].map((k) => (b[k] - a[k]) / l) as V3 };
  }));

function limbs(x: number, y: number, z: number): number {
  let best = 9;
  for (const { bones, low, high } of LIMBS) {
    const out = Math.max(low[0] - x, x - high[0], low[1] - y, y - high[1], low[2] - z, z - high[2]);
    if (out > 0) { best = Math.min(best, out + 0.1); continue; }
    let d = 9;
    bones.forEach(([a, b, ra, rb], i) => { d = join(d, cone(x, y, z, a, b, ra, rb), i < 3 ? 0.05 : 0.020); });
    best = Math.min(best, d);
  }
  return best;
}

// ---------------------------------------------------------------- the tail

const TAIL_FROM = -1.3;
const TAIL_LONG = 3.35;
const tailRadius = (s: number) => 0.128 * (1 - s / TAIL_LONG) ** 0.92 + 0.021;
/** While the surface is made the tail is straight */
function tail(x: number, y: number, z: number): number {
  const s = Math.max(0, Math.min(TAIL_LONG, TAIL_FROM - x));
  const r = tailRadius(s);
  return (Math.hypot(Math.max(0, TAIL_FROM - TAIL_LONG - x), y - TAIL_Y, z * 1.12) - r) * 0.96;
}
const TAIL_Y = -0.098;
/** The line of the curled tail, as points and directions at even steps: it leaves the body, sinks, and winds into a spiral beside the branch */
const CURL = (() => {
  const n = 600;
  const ds = TAIL_LONG / n;
  let [x, y, angle] = [TAIL_FROM, TAIL_Y, Math.PI];
  const line: number[][] = [];
  for (let i = 0; i <= n + 20; i++) {
    const s = i * ds;
    line.push([x, y, angle]);
    // Straight at first. Then it bends ever more tightly, as a spiral does whose radius shrinks evenly with its angle.
    const ease = Math.max(0, Math.min(1, (s - 0.05) / 0.5));
    const left = Math.max(0.02, 1 - s / (TAIL_LONG + 0.10));
    const bend = (ease * ease * (3 - 2 * ease)) / (0.475 * left ** 0.62);
    angle += bend * ds;
    x += Math.cos(angle) * ds;
    y += Math.sin(angle) * ds;
  }
  return line;
})();
function curl(p: Float32Array): void {
  for (let i = 0; i < p.length; i += 3) {
    const s = TAIL_FROM - p[i];
    if (s <= 0) continue;
    const t = Math.min(CURL.length - 1.001, (s / TAIL_LONG) * 600);
    const k = Math.floor(t);
    const [a, b] = [CURL[k], CURL[k + 1]];
    const [cx, cy, angle] = [0, 1, 2].map((j) => a[j] + (t - k) * (b[j] - a[j]));
    const up = p[i + 1] - TAIL_Y;
    // Beyond the body, −x is the way the tail runs, and y is at right angles to it
    p[i] = cx + Math.sin(angle) * up;
    p[i + 1] = cy - Math.cos(angle) * up;
    const aside = Math.max(0, Math.min(1, s / 1.1));
    p[i + 2] += 0.30 * aside * aside * (3 - 2 * aside);
  }
}

// ---------------------------------------------------------------- the whole animal

function animal(x: number, y: number, z: number): number {
  z = Math.abs(z) < 1e-9 ? 1e-9 : z;
  let d = x > FROM - 0.3 ? trunk(x, y, z) : 9;
  if (x < TAIL_FROM + 0.35) d = join(d, tail(x, y, z), 0.05);
  if (x > 0.95) d = headParts(d, x, y, Math.abs(z));
  return join(d, limbs(x, y, z), 0.07);
}

/** Random numbers that are the same every time */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export interface Chameleon extends Surface {
  links: Links;
  normals: Float32Array;
  /** How open each point lies, 0 to 1 */
  open: Float32Array;
  /** How far each point is from the eye that faces the visitor, over the skin */
  away: Float32Array;
  /** Eight numbers for each scale: place, radius, and then direction and what share of a turn it is given */
  scales: Float32Array;
  /** For each scale the three points of the equation about it */
  corners: Uint32Array;
  /** The cones of the crests along back, throat and belly, in the same form as the scales, and their points */
  spines: Float32Array;
  spineCorners: Uint32Array;
}

/** How large the scales are about a place on the uncurled animal */
function grain(x: number, y: number, z: number): number {
  const [ex, ey, ez] = [x - EYE.at[0], y - EYE.at[1], Math.abs(z) - EYE.at[2]];
  const eye = Math.hypot(ex, ey, ez);
  if (eye < EYE.radius * 1.35) return 0.0072;
  if (x > 1.02) return y > 0.22 ? 0.0128 : 0.0102;
  if (x < TAIL_FROM) return 0.0092 - 0.0032 * Math.min(1, (TAIL_FROM - x) / TAIL_LONG);
  if (y < -0.74) return 0.0062;
  if (limbs(x, y, z) < 0.012) return 0.0074;
  return 0.0098;
}

/** The animal with points about `h` apart. Finer ones also get the smallest scales. */
export function growChameleon(h: number): Chameleon {
  const { points, triangles } = meshOf(animal, [TAIL_FROM - TAIL_LONG - 0.12, -1.32, -0.56], [2.06, 0.66, 0.56], h);
  const n = points.length / 3;
  const open = new Float32Array(n);
  const rest = points.slice();
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [points[3 * i], points[3 * i + 1], points[3 * i + 2]];
    const g = slopeOf(animal, x, y, z);
    let shut = 0;
    for (const [far, share] of [[0.03, 0.28], [0.07, 0.26], [0.14, 0.24], [0.26, 0.22]]) shut += share * Math.max(0, 1 - animal(x + far * g[0], y + far * g[1], z + far * g[2]) / far);
    open[i] = Math.max(0, 1 - shut);
  }
  curl(points);
  const surface = { points, triangles };
  flip(surface);
  const links = linksOf(surface);
  const normals = normalsOf(surface);
  return { ...surface, links, normals, open, away: walk(surface, links, [EYE.at[0], EYE.at[1], EYE.at[2] + EYE.radius]), ...cover(surface, rest, normals, h < 0.025), ...crests(surface, rest, normals) };
}

function normalsOf({ points: p, triangles: t }: Surface): Float32Array {
  const out = new Float32Array(p.length);
  for (let f = 0; f < t.length; f += 3) {
    const [a, b, c] = [3 * t[f], 3 * t[f + 1], 3 * t[f + 2]];
    const [ux, uy, uz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
    const [vx, vy, vz] = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    for (const i of [a, b, c]) { out[i] += uy * vz - uz * vy; out[i + 1] += uz * vx - ux * vz; out[i + 2] += ux * vy - uy * vx; }
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1;
    for (let k = 0; k < 3; k++) out[i + k] /= l;
  }
  return out;
}

/** The length of the shortest way along sides of triangles from the point nearest to `from` */
function walk({ points: p }: Surface, { start, near }: Links, from: V3): Float32Array {
  const n = p.length / 3;
  const far = new Float32Array(n).fill(Infinity);
  let first = 0;
  let best = Infinity;
  for (let i = 0; i < n; i++) { const d = Math.hypot(p[3 * i] - from[0], p[3 * i + 1] - from[1], p[3 * i + 2] - from[2]); if (d < best) { best = d; first = i; } }
  far[first] = 0;
  let edge = [first];
  while (edge.length) {
    const next = new Set<number>();
    for (const i of edge)
      for (let k = start[i]; k < start[i + 1]; k++) {
        const j = near[k];
        const d = far[i] + Math.hypot(p[3 * i] - p[3 * j], p[3 * i + 1] - p[3 * j + 1], p[3 * i + 2] - p[3 * j + 2]);
        if (d < far[j] - 1e-6) { far[j] = d; next.add(j); }
      }
    edge = [...next];
  }
  return far;
}

/** Covers the skin with round scales that do not overlap: first the rows along lips and ridge, then large ones, then ever smaller ones between them */
function cover({ points, triangles }: Surface, rest: Float32Array, normals: Float32Array, fine: boolean): Pick<Chameleon, 'scales' | 'corners'> {
  const roll = dice(11);
  const F = triangles.length / 3;
  const upTo = new Float64Array(F);
  let total = 0;
  for (let f = 0; f < F; f++) {
    const [a, b, c] = [3 * triangles[3 * f], 3 * triangles[3 * f + 1], 3 * triangles[3 * f + 2]];
    const [ux, uy, uz] = [points[b] - points[a], points[b + 1] - points[a + 1], points[b + 2] - points[a + 2]];
    const [vx, vy, vz] = [points[c] - points[a], points[c + 1] - points[a + 1], points[c + 2] - points[a + 2]];
    const size = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    // Small scales need more tries
    total += size / grain(rest[a], rest[a + 1], rest[a + 2]) ** 2;
    upTo[f] = total;
  }
  const CELL = 0.05;
  const buckets = new Map<number, number[]>();
  const key = (x: number, y: number, z: number) => (Math.floor(x / CELL) + 200) * 1048576 + (Math.floor(y / CELL) + 200) * 1024 + Math.floor(z / CELL) + 200;
  const scales: number[] = [];
  const corners: number[] = [];
  const free = (x: number, y: number, z: number, r: number, squeeze: number) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++)
      for (const s of buckets.get(key(x + i * CELL, y + j * CELL, z + k * CELL)) ?? [])
        if (Math.hypot(scales[s] - x, scales[s + 1] - y, scales[s + 2] - z) < (scales[s + 3] + r) * squeeze) return false;
    return true;
  };
  const put = (f: number, s: number, t: number, r: number) => {
    const ids = [triangles[3 * f], triangles[3 * f + 1], triangles[3 * f + 2]];
    const w = [1 - s - t, s, t];
    const mix = (from: Float32Array, k: number) => w[0] * from[3 * ids[0] + k] + w[1] * from[3 * ids[1] + k] + w[2] * from[3 * ids[2] + k];
    const p = [mix(points, 0), mix(points, 1), mix(points, 2)];
    const c = key(p[0], p[1], p[2]);
    const list = buckets.get(c);
    if (list) list.push(scales.length);
    else buckets.set(c, [scales.length]);
    scales.push(...p, r, mix(normals, 0), mix(normals, 1), mix(normals, 2), roll());
    corners.push(...ids);
  };
  /** Triangles by where they are, to find the one nearest to a place */
  const head = new Map<number, number[]>();
  for (let f = 0; f < F; f++) {
    const a = 3 * triangles[3 * f];
    if (points[a] < 1) continue;
    const c = key(points[a], points[a + 1], points[a + 2]);
    const list = head.get(c);
    if (list) list.push(f);
    else head.set(c, [f]);
  }
  /** One scale at the place of the skin nearest to `p`, if there is room. Those that line the mouth are dark, which a negative number says. */
  const set = (p: V3, r: number, dark = false) => {
    let best = 0.07;
    let spot: [number, number, number] | null = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++)
      for (const f of head.get(key(p[0] + i * CELL, p[1] + j * CELL, p[2] + k * CELL)) ?? []) {
        const [a, b, c] = [3 * triangles[3 * f], 3 * triangles[3 * f + 1], 3 * triangles[3 * f + 2]];
        const [u, v, w] = [0, 1, 2].reduce<[number[], number[], number[]]>((o, k2) => { o[0].push(points[b + k2] - points[a + k2]); o[1].push(points[c + k2] - points[a + k2]); o[2].push(p[k2] - points[a + k2]); return o; }, [[], [], []]);
        const dot = (x: number[], y: number[]) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
        const [uu, uv, vv, uw, vw] = [dot(u, u), dot(u, v), dot(v, v), dot(u, w), dot(v, w)];
        const det = Math.max(1e-14, uu * vv - uv * uv);
        let s = Math.max(0, Math.min(1, (vv * uw - uv * vw) / det));
        let t = Math.max(0, Math.min(1, (uu * vw - uv * uw) / det));
        if (s + t > 1) [s, t] = [s / (s + t), t / (s + t)];
        const d = Math.hypot(...w.map((x, k2) => x - s * u[k2] - t * v[k2]));
        if (d < best) { best = d; spot = [f, s, t]; }
      }
    if (!spot) return;
    const ids = [0, 1, 2].map((k) => 3 * triangles[3 * spot![0] + k]);
    const at = [0, 1, 2].map((k) => (1 - spot![1] - spot![2]) * points[ids[0] + k] + spot![1] * points[ids[1] + k] + spot![2] * points[ids[2] + k]);
    if (!dark && !free(at[0], at[1], at[2], r, 0.86)) return;
    put(...spot, r);
    if (dark) scales[scales.length - 1] = -1;
  };
  /** Scales at even steps along a line on both sides of the head */
  const row = (line: V3[], up: number, r: number, apart: number, dark = false) => {
    for (const side of [1, -1]) {
      let owed = 0;
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]];
        const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        for (; owed < long; owed += 2 * apart * r) {
          const t = owed / long;
          set([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]) + up, side * (a[2] + t * (b[2] - a[2]))], r, dark);
        }
        owed -= long;
      }
    }
  };
  // The turret is covered ring by ring about its opening
  const e = EYE.radius;
  for (const side of [1, -1])
    for (let ring = 0.285, k = 0; ring < 1.42; ring += 0.092, k++) {
      const many = Math.round((2 * Math.PI * Math.sin(ring)) / 0.100);
      for (let i = 0; i < many; i++) {
        const t = ((i + 0.5 * (k % 2)) / many) * 2 * Math.PI;
        set([EYE.at[0] + e * Math.sin(ring) * Math.cos(t), EYE.at[1] + e * Math.sin(ring) * Math.sin(t), side * (EYE.at[2] + e * Math.cos(ring))], 0.0072);
      }
    }
  row(MOUTH, 0, 0.0034, 0.55, true);
  row(MOUTH, 0.0135, 0.0102, 1.02);
  row(MOUTH, -0.0135, 0.0102, 1.02);
  row(RIDGE, 0.010, 0.0155, 1.02);
  // Share of the usual size, tries, and how closely they may press together
  for (const [size, tries, squeeze] of [[1.55, 0.05, 2.0], [1.06, 1.5, 0.94], [0.84, 1.9, 0.92], [0.64, 2.4, 0.90], [0.46, fine ? 3.2 : 0, 0.88]] as const) {
    const many = Math.round(total * 0.32 * tries);
    for (let i = 0; i < many; i++) {
      const at = roll() * total;
      let [lo, hi] = [0, F - 1];
      while (lo < hi) { const m = (lo + hi) >> 1; if (upTo[m] < at) lo = m + 1; else hi = m; }
      let [s, t] = [roll(), roll()];
      if (s + t > 1) [s, t] = [1 - s, 1 - t];
      const [a, b, c] = [3 * triangles[3 * lo], 3 * triangles[3 * lo + 1], 3 * triangles[3 * lo + 2]];
      const q = [0, 1, 2].map((k) => (1 - s - t) * rest[a + k] + s * rest[b + k] + t * rest[c + k]);
      if (pupil(q)) continue;
      const r = grain(q[0], q[1], q[2]) * size * (0.92 + 0.16 * roll());
      const p = [0, 1, 2].map((k) => (1 - s - t) * points[a + k] + s * points[b + k] + t * points[c + k]);
      if (free(p[0], p[1], p[2], r, squeeze)) put(lo, s, t, r);
    }
  }
  return { scales: Float32Array.from(scales), corners: Uint32Array.from(corners) };
}
/** Rows of cones along the middle of the back and tail, under the chin, and along the belly */
function crests({ points }: Surface, rest: Float32Array, normals: Float32Array): Pick<Chameleon, 'spines' | 'spineCorners'> {
  const middle: number[] = [];
  for (let i = 0; i < rest.length / 3; i++) if (Math.abs(rest[3 * i + 2]) < 0.022) middle.push(i);
  const spines: number[] = [];
  const ids: number[] = [];
  const roll = dice(5);
  const place = (x: number, up: boolean, size: number) => {
    const y = x > TAIL_FROM ? (up ? backAt(x) : bellyAt(x)) : TAIL_Y + (up ? 1 : -1) * tailRadius(TAIL_FROM - x);
    let [best, at] = [0.04, -1];
    for (const i of middle) {
      const d = Math.hypot(rest[3 * i] - x, rest[3 * i + 1] - y, rest[3 * i + 2]);
      if (d < best) { best = d; at = i; }
    }
    if (at < 0) return;
    spines.push(points[3 * at], points[3 * at + 1], points[3 * at + 2], size * (0.9 + 0.2 * roll()), normals[3 * at], normals[3 * at + 1], normals[3 * at + 2], roll());
    ids.push(at, at, at);
  };
  for (let x = 0.99; x > TAIL_FROM - 2.4;) {
    const size = x > 0.7 ? 0.030 + 0.05 * (0.99 - x) : 0.0445 - 0.0125 * (0.7 - x);
    if (size < 0.012) break;
    place(x, true, size);
    x -= size * 0.92;
  }
  for (let x = 1.80; x > 0.9; x -= 0.034) place(x, false, 0.014 + 0.022 * Math.sin((Math.PI * (1.85 - x)) / 1.0));
  for (let x = 0.86; x > -0.9; x -= 0.030) place(x, false, 0.0145);
  return { spines: Float32Array.from(spines), spineCorners: Uint32Array.from(ids) };
}
/** The small opening in the turret */
const pupil = ([x, y, z]: number[]) => Math.abs(z) > EYE.at[2] && Math.hypot(x - EYE.at[0], y - EYE.at[1]) < 0.039;
