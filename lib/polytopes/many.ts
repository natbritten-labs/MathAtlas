/** What happens to balls, cubes and their relatives in many dimensions; and how many corners a random hull has. */
import { hull2, type P2 } from './flat';
import { gaussian, unit, type Vec } from './vec';

/** Volume of the ball of radius one. */
export const ballVolume = (d: number): number => (d === 0 ? 1 : d === 1 ? 2 : (ballVolume(d - 2) * 2 * Math.PI) / d);
/** The (d − 1)-volume of the middle slice of a ball of volume one. */
export const ballSlice = (d: number): number => ballVolume(d - 1) / ballVolume(d) ** ((d - 1) / d);

/**
 * The volume of the slice of a cube of volume one, centred at the origin, by the plane a·x = t at each of a row
 * of places. It is the density of a·x for a random point of the cube: boxes smeared over one another. The last
 * smear is done exactly, from the running total of the others.
 */
export function cubeSlices(direction: Vec, cells = 2400): { t: number[]; volume: number[] } {
  const a = unit(direction).map(Math.abs).filter((v) => v > 1e-6).sort((x, y) => y - x);
  const reach = a.reduce((s, v) => s + v, 0) / 2 + 1e-9;
  const h = (2 * reach) / cells;
  const t = Array.from({ length: cells + 1 }, (_, i) => -reach + i * h);
  // Running total of the first box, then each further box averages over its own width.
  let total = t.map((x) => Math.max(0, Math.min(1, x / a[0] + 0.5)));
  const volume = (F: number[], w: number) => t.map((x) => (read(F, x + w / 2) - read(F, x - w / 2)) / w);
  const read = (F: number[], x: number) => {
    const p = (x + reach) / h;
    if (p <= 0) return 0;
    if (p >= cells) return 1;
    const i = Math.floor(p);
    return F[i] + (p - i) * (F[i + 1] - F[i]);
  };
  if (a.length === 1) return { t, volume: t.map((x) => (Math.abs(x) <= a[0] / 2 ? 1 / a[0] : 0)) };
  for (const w of a.slice(1, -1)) {
    // Average of F over a window: differences of its own running total.
    const G = [0];
    for (let i = 1; i <= cells; i++) G.push(G[i - 1] + ((total[i] + total[i - 1]) / 2) * h);
    const at = (x: number) => {
      const p = (x + reach) / h;
      if (p <= 0) return 0;
      if (p >= cells) return G[cells] + (x - reach);
      const i = Math.floor(p);
      const f = p - i;
      return G[i] + h * f * (total[i] + (f / 2) * (total[i + 1] - total[i]));
    };
    total = t.map((x) => (at(x + w / 2) - at(x - w / 2)) / w);
  }
  return { t, volume: volume(total, a[a.length - 1]) };
}
/** Volume of the slice through the middle. */
export const middleSlice = (direction: Vec): number => {
  const s = cubeSlices(direction);
  return s.volume[s.volume.length >> 1];
};
/** The corners of the polygon in which a plane a·x = t cuts the cube of side one in space. */
export function hexagonOf(direction: Vec, level: number): number[][] {
  const a = unit(direction);
  const out: number[][] = [];
  for (let axis = 0; axis < 3; axis++) for (const p of [-0.5, 0.5]) for (const q of [-0.5, 0.5]) {
    if (Math.abs(a[axis]) < 1e-9) continue;
    const [i, j] = [(axis + 1) % 3, (axis + 2) % 3];
    const x = (level - a[i] * p - a[j] * q) / a[axis];
    if (Math.abs(x) > 0.5 + 1e-9) continue;
    const pt = [0, 0, 0];
    [pt[axis], pt[i], pt[j]] = [x, p, q];
    if (!out.some((o) => Math.hypot(o[0] - pt[0], o[1] - pt[1], o[2] - pt[2]) < 1e-7)) out.push(pt);
  }
  return out;
}

export type Body = 'cube' | 'ball' | 'cross' | 'simplex';
export const BODIES: { id: Body; name: string }[] = [
  { id: 'cube', name: 'Cube' },
  { id: 'ball', name: 'Ball' },
  { id: 'cross', name: 'Cross-polytope' },
  { id: 'simplex', name: 'Simplex' },
];
/** An evenly distributed point of a body, scaled so that each coordinate has variance one (for the simplex, on average). */
export function sample(body: Body, d: number, rnd: () => number): number[] {
  if (body === 'cube') return Array.from({ length: d }, () => (rnd() * 2 - 1) * Math.sqrt(3));
  if (body === 'ball') {
    const g = unit(Array.from({ length: d }, () => gaussian(rnd)));
    const r = rnd() ** (1 / d) * Math.sqrt(d + 2);
    return g.map((v) => v * r);
  }
  const e = Array.from({ length: d + 1 }, () => -Math.log(1 - rnd()));
  const s = e.reduce((a, b) => a + b, 0);
  if (body === 'cross') {
    // |x₁| + … + |x_d| ≤ 1 has variance 2/((d + 1)(d + 2)) along each axis.
    const k = Math.sqrt(((d + 1) * (d + 2)) / 2) / s;
    return e.slice(0, d).map((v) => (rnd() < 0.5 ? -v : v) * k);
  }
  // The regular simplex in d dimensions, as d + 1 numbers with sum zero: its length there is the length here.
  const k = Math.sqrt((d + 1) * (d + 2));
  return e.map((v) => (v / s - 1 / (d + 1)) * k);
}

/** The shadow on a plane of a box or cross-polytope in d dimensions, thrown in a random direction. */
export function shadow(body: 'cube' | 'cross', d: number, rnd: () => number): P2[] {
  const g = Array.from({ length: d }, (): P2 => [gaussian(rnd), gaussian(rnd)]);
  if (body === 'cross') return hull2(g.flatMap(([x, y]): P2[] => [[x, y], [-x, -y]]));
  // The shadow of a cube is a sum of segments: put their directions in order and walk round.
  const s = g.map(([x, y]): P2 => (y < 0 || (y === 0 && x < 0) ? [-x, -y] : [x, y])).sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
  let at: P2 = [-s.reduce((t, p) => t + p[0], 0), -s.reduce((t, p) => t + p[1], 0)];
  const out: P2[] = [];
  for (const k of [2, -2]) for (const [x, y] of s) {
    out.push(at);
    at = [at[0] + k * x, at[1] + k * y];
  }
  return out;
}
/** Smallest circle radius round the origin that holds a shape, divided by the largest it holds. 1 for a disc. */
export function unevenness(p: readonly P2[]): number {
  const outer = Math.max(...p.map(([x, y]) => Math.hypot(x, y)));
  const inner = Math.min(...p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return l > 1e-12 ? Math.abs(a[0] * b[1] - a[1] * b[0]) / l : Infinity;
  }));
  return outer / inner;
}

export type Cloud = 'disc' | 'square' | 'triangle' | 'normal';
export const CLOUDS: { id: Cloud; name: string }[] = [
  { id: 'disc', name: 'Disc' },
  { id: 'square', name: 'Square' },
  { id: 'triangle', name: 'Triangle' },
  { id: 'normal', name: 'Bell-shaped' },
];
export function cloudPoint(kind: Cloud, rnd: () => number): P2 {
  if (kind === 'normal') return [gaussian(rnd) * 0.33, gaussian(rnd) * 0.33];
  if (kind === 'disc') {
    const [r, a] = [Math.sqrt(rnd()), 2 * Math.PI * rnd()];
    return [r * Math.cos(a), r * Math.sin(a)];
  }
  if (kind === 'square') return [1.7 * (rnd() - 0.5), 1.7 * (rnd() - 0.5)];
  let [u, v] = [rnd(), rnd()];
  if (u + v > 1) [u, v] = [1 - u, 1 - v];
  return [-1 + 2 * u + v, -0.8 + 1.7 * v];
}
/** The law for the average number of corners of the hull of n random points, for large n (Rényi and Sulanke 1963). */
export function cornerLaw(kind: Cloud, n: number): number {
  const g = 0.5772156649;
  // Γ(5/3) (2/3)^{2/3} · 2π / π^{1/3}, about 3.383
  if (kind === 'disc') return 3.3832 * Math.cbrt(n);
  if (kind === 'normal') return 2 * Math.sqrt(2 * Math.PI * Math.log(n));
  const sidesOf = kind === 'square' ? 4 : 3;
  // For a triangle or a parallelogram the constant is known: (2r/3)(ln n + γ) and −(2/3)·r·ln 2 correction for the square.
  return ((2 * sidesOf) / 3) * (Math.log(n) + g) - (kind === 'square' ? (8 / 3) * Math.LN2 : 0);
}
export const cornersOfCloud = (kind: Cloud, n: number, rnd: () => number): number => hull2(Array.from({ length: n }, () => cloudPoint(kind, rnd))).length;

export type Cloud3 = 'ball' | 'box' | 'normal' | 'shell' | 'clumps';
export function cloud3(kind: Cloud3, n: number, rnd: () => number): number[][] {
  const g = () => [gaussian(rnd), gaussian(rnd), gaussian(rnd)];
  const seeds = Array.from({ length: 5 }, () => unit(g()).map((v) => v * 0.6));
  return Array.from({ length: n }, (_, i) => {
    if (kind === 'box') return [0, 0, 0].map(() => 1.3 * (rnd() - 0.5));
    if (kind === 'normal') return g().map((v) => v * 0.28);
    if (kind === 'clumps') return g().map((v, k) => v * 0.13 + seeds[i % 5][k]);
    const r = kind === 'shell' ? 1 : Math.cbrt(rnd());
    return unit(g()).map((v) => v * r);
  });
}
