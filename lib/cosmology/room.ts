import { expansion2, type Universe } from '@/lib/relativity/cosmology';
import { grownToday, ripple, type Mix } from './structure';
import { growth, OURS, timeAt, timeline, hubbleGyr } from './universe';

/** The numbers behind the cosmic web on the module page, whose particles are moved by the graphics card. */
export const MIX: Mix = { matter: OURS.matter, baryons: 0.0493, h: OURS.h0 / 100, streaming: 0 };
const START = 0.02;

export interface Course {
  /** Scale factor at the end of each step; the first is the start */
  a: number[];
  /** Step i carries a particle by drift[i] × its momentum */
  drift: number[];
  /** The push after step i, for a force of i k δ / k² (lengths in box sides, time in 1/H0) */
  kick: number[];
  /** Where Zel'dovich puts the particles at the start, and their momentum half a step later, for a unit shift today */
  shift: number;
  pace: number;
  /** Billions of years since the Big Bang at each of `a` */
  age: number[];
}
/** Integral of da a^(power − 1) / E(a), by Simpson's rule */
function span(u: Universe, a0: number, a1: number, power: number): number {
  const f = (a: number) => a ** (power - 1) / Math.sqrt(expansion2(u, a));
  return ((a1 - a0) / 6) * (f(a0) + 4 * f((a0 + a1) / 2) + f(a1));
}
/**
 * Leapfrog from the young universe to today, as in nbody.ts but with places and momenta half a step
 * apart, so that the places move evenly while the next force is worked out. Steps are even in √a,
 * which gives the time when threads form its share of the picture.
 */
export function course(steps: number, u: Universe = OURS): Course {
  const root = Math.sqrt(START);
  const at = (i: number) => (root + ((1 - root) * i) / steps) ** 2;
  const a = Array.from({ length: steps + 1 }, (_, i) => at(i));
  const half = a.map((_, i) => at(i + 0.5));
  const [first, soon, now] = growth(u, [START, half[0], 1]);
  const clock = timeline(u)!;
  return {
    a,
    drift: Array.from({ length: steps }, (_, i) => span(u, a[i], a[i + 1], -2)),
    kick: Array.from({ length: steps }, (_, i) => (i + 1 < steps ? ((1.5 * u.matter) / a[i + 1]) * span(u, half[i], half[i + 1], 0) : 0)),
    shift: first.d / now.d,
    pace: (half[0] ** 2 * Math.sqrt(expansion2(u, half[0])) * soon.f * soon.d) / now.d,
    age: a.map((x) => timeAt(clock, x) * hubbleGyr(u.h0)),
  };
}

/**
 * Size of a single wave today if it had grown gently, in a box `width` Mpc/h wide, for waves of 1 to
 * `most` to the box, evenly spaced in the logarithm: the root of the density's variance per mode.
 */
export function waveSizes(width: number, most: number, samples: number): Float32Array {
  const grown = grownToday(OURS);
  return Float32Array.from({ length: samples }, (_, i) => {
    const n = most ** (i / (samples - 1));
    return Math.sqrt(ripple((2 * Math.PI * n) / width, MIX, grown) / (4 * Math.PI * n ** 3));
  });
}

/** Matter in a box `width` Mpc/h wide, in suns */
export const boxMass = (width: number) => (2.775e11 * MIX.matter * width ** 3) / MIX.h;

export interface Knot {
  /** Its middle, from 0 to 1 along each side of the box */
  at: [number, number, number];
  /** Share of the matter in the box that lies within `reach` cells of its middle */
  share: number;
}
/**
 * The heaviest knots in a periodic box of n³ cells, heaviest first. `matter(i)` is what cell
 * x + n(y + nz) holds. Two knots are never closer than twice the reach.
 */
export function findKnots(matter: (i: number) => number, n: number, reach: number, most: number): Knot[] {
  const cells = Float32Array.from({ length: n ** 3 }, (_, i) => matter(i));
  const total = cells.reduce((s, v) => s + v, 0);
  const wrap = (v: number) => ((v % n) + n) % n;
  const r = Math.ceil(reach);
  const near: [number, number, number][] = [];
  for (let z = -r; z <= r; z++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    if (x * x + y * y + z * z <= reach * reach) near.push([x, y, z]);
  }
  const candidates = Array.from(cells.keys()).filter((i) => cells[i] > (8 * total) / n ** 3).sort((i, j) => cells[j] - cells[i]);
  const found: (Knot & { cell: [number, number, number] })[] = [];
  const apart = (p: number, q: number) => { const d = Math.abs(p - q); return Math.min(d, n - d); };
  for (const i of candidates) {
    if (found.length >= most) break;
    const cell: [number, number, number] = [i % n, Math.floor(i / n) % n, Math.floor(i / (n * n))];
    if (found.some((k) => Math.hypot(...cell.map((v, axis) => apart(v, k.cell[axis]))) < 2 * reach)) continue;
    let sum = 0;
    let core = 0;
    const lean = [0, 0, 0];
    for (const d of near) {
      const m = cells[wrap(cell[0] + d[0]) + n * (wrap(cell[1] + d[1]) + n * wrap(cell[2] + d[2]))];
      sum += m;
      // The middle is found from the nearest cells alone, or a neighbour would pull it away
      if (Math.max(...d.map(Math.abs)) > 1) continue;
      core += m;
      d.forEach((v, axis) => { lean[axis] += v * m; });
    }
    found.push({ cell, share: sum / total, at: cell.map((v, axis) => wrap(v + 0.5 + lean[axis] / core) / n) as Knot['at'] });
  }
  return found.sort((p, q) => q.share - p.share).map(({ at, share }) => ({ at, share }));
}
