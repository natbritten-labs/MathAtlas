/** Iterated function systems: a few shrinking maps of the plane, and the one shape made of its own images. */
import { cumulative, draw, makeRandom } from '@/lib/quantum-mechanics/random';

/** (x, y) → (a x + b y + e, c x + d y + f). */
export interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

export type Point = [number, number];

export const applyMap = (m: Affine, [x, y]: readonly [number, number]): Point => [m.a * x + m.b * y + m.e, m.c * x + m.d * y + m.f];

/** First n, then m. */
export const composeMaps = (m: Affine, n: Affine): Affine => ({
  a: m.a * n.a + m.b * n.c,
  b: m.a * n.b + m.b * n.d,
  c: m.c * n.a + m.d * n.c,
  d: m.c * n.b + m.d * n.d,
  e: m.a * n.e + m.b * n.f + m.e,
  f: m.c * n.e + m.d * n.f + m.f,
});

export const IDENTITY: Affine = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Shrink by `ratio`, turn by `turn` radians (after a reflection in the x-axis if `flip`), then place the unit square's corner (0, 0) at (e, f). */
export function similarity(ratio: number, turn: number, e: number, f: number, flip = false): Affine {
  const [c, s] = [ratio * Math.cos(turn), ratio * Math.sin(turn)];
  return flip ? { a: c, b: s, c: s, d: -c, e, f } : { a: c, b: -s, c: s, d: c, e, f };
}

/** Largest and smallest stretch of a map. Equal for a similarity. */
export function stretches({ a, b, c, d }: Affine): [number, number] {
  const p = Math.hypot(a + d, c - b) / 2;
  const q = Math.hypot(a - d, b + c) / 2;
  return [p + q, Math.abs(p - q)];
}

export const isSimilarity = (m: Affine) => {
  const [hi, lo] = stretches(m);
  return hi - lo < 1e-6 * Math.max(hi, 1e-9);
};

/**
 * The s with r₁ˢ + r₂ˢ + … = 1 (Moran 1946). Every ratio must lie strictly between 0 and 1.
 * Null when there are no such maps.
 */
export function moranDimension(ratios: readonly number[]): number | null {
  if (!ratios.length || ratios.some((r) => !(r > 0 && r < 1))) return null;
  const sum = (s: number) => ratios.reduce((t, r) => t + r ** s, 0);
  let lo = 0;
  let hi = 1;
  while (sum(hi) > 1) {
    hi *= 2;
    if (hi > 1e6) return null;
  }
  for (let k = 0; k < 200 && hi - lo > 1e-14 * hi; k++) {
    const mid = (lo + hi) / 2;
    if (sum(mid) > 1) lo = mid;
    else hi = mid;
  }
  return ratios.length === 1 ? 0 : (lo + hi) / 2;
}

/** Chances in proportion to each map's area, with a floor so that a map onto a line is still used. */
export function areaChances(maps: readonly Affine[], floor = 0.01): number[] {
  const w = maps.map((m) => Math.max(floor, Math.abs(m.a * m.d - m.b * m.c)));
  const total = w.reduce((s, v) => s + v, 0);
  return w.map((v) => v / total);
}

/** Points of the random orbit: pick a map by its chance, apply it, mark the point. Also which map was used last. */
export function chaosGame(maps: readonly Affine[], chances: readonly number[], count: number, seed: number, skip = 50): { points: Float64Array; last: Uint8Array } {
  const rand = makeRandom(seed);
  const c = cumulative(chances);
  const points = new Float64Array(2 * count);
  const last = new Uint8Array(count);
  let p: Point = [0.5, 0.5];
  for (let k = -skip; k < count; k++) {
    const i = draw(c, rand);
    p = applyMap(maps[i], p);
    if (Math.abs(p[0]) > 1e6 || Math.abs(p[1]) > 1e6 || Number.isNaN(p[0] + p[1])) p = [0.5, 0.5];
    if (k >= 0) {
      points[2 * k] = p[0];
      points[2 * k + 1] = p[1];
      last[k] = i;
    }
  }
  return { points, last };
}

/** All images of the starting frame after `depth` rounds, at most `limit` of them; `depth` is the depth reached. */
export function piecesAt(maps: readonly Affine[], depth: number, limit = 20000): { pieces: Affine[]; depth: number } {
  let pieces: Affine[] = [IDENTITY];
  let k = 0;
  for (; k < depth && pieces.length * maps.length <= limit; k++) pieces = pieces.flatMap((p) => maps.map((m) => composeMaps(p, m)));
  return { pieces, depth: k };
}

/**
 * The attractor point by point: pieces are cut up until each is smaller than `size`, and one point
 * of each is kept. Unlike the chaos game nothing is left to chance. `first` is the map applied last.
 * If that takes more than `limit` points the pieces are left larger, and `complete` is false.
 */
export function attractorPoints(maps: readonly Affine[], size: number, limit = 60000): { points: Float64Array; first: Uint8Array; complete: boolean } {
  let p: Point = [0.5, 0.5];
  for (let k = 0; k < 200; k++) p = applyMap(maps[0], p); // a point of the attractor: the first map's fixed point
  for (let cut = size; ; cut *= 1.4) {
    const out: number[] = [];
    const first: number[] = [];
    const stack: { m: Affine; i: number }[] = maps.map((m, i) => ({ m, i })).reverse();
    while (stack.length && first.length <= limit) {
      const { m, i } = stack.pop()!;
      if (stretches(m)[0] < cut) {
        const q = applyMap(m, p);
        out.push(q[0], q[1]);
        first.push(i);
      } else for (let j = maps.length - 1; j >= 0; j--) stack.push({ m: composeMaps(m, maps[j]), i });
    }
    if (first.length <= limit) return { points: Float64Array.from(out), first: Uint8Array.from(first), complete: cut === size };
  }
}

/** Hutchinson's step on a picture of n × n cells over the unit square: the union of its images. */
export function hutchinsonStep(cells: Uint8Array, n: number, maps: readonly Affine[]): Uint8Array {
  const out = new Uint8Array(n * n);
  for (const m of maps) {
    // Run the map backwards from each cell, so that no gaps appear.
    const det = m.a * m.d - m.b * m.c;
    if (Math.abs(det) < 1e-12) continue;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) / n - m.e;
        const y = (j + 0.5) / n - m.f;
        const u = Math.floor(((m.d * x - m.b * y) / det) * n);
        const v = Math.floor(((-m.c * x + m.a * y) / det) * n);
        if (u >= 0 && v >= 0 && u < n && v < n && cells[v * n + u]) out[j * n + i] = 1;
      }
    }
  }
  return out;
}

/** Greatest distance from a point of one finite set to the nearest point of the other, both ways (the Hausdorff distance). */
export function hausdorffDistance(p: ArrayLike<number>, q: ArrayLike<number>): number {
  const oneWay = (a: ArrayLike<number>, b: ArrayLike<number>) => {
    let worst = 0;
    for (let i = 0; i < a.length; i += 2) {
      let best = Infinity;
      for (let j = 0; j < b.length && best > worst; j += 2) best = Math.min(best, (a[i] - b[j]) ** 2 + (a[i + 1] - b[j + 1]) ** 2);
      if (best > worst) worst = best;
    }
    return Math.sqrt(worst);
  };
  return Math.max(oneWay(p, q), oneWay(q, p));
}

/**
 * How much the first-level pieces overlap: the share of occupied cells of an n × n grid over the
 * attractor that hold points of more than one piece. Pieces that only touch give a small share that
 * falls as the grid is refined, so it is an indication and not a proof.
 */
export function overlapShare(points: ArrayLike<number>, piece: ArrayLike<number>, n = 128): number {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let k = 0; k < points.length; k += 2) {
    x0 = Math.min(x0, points[k]);
    x1 = Math.max(x1, points[k]);
    y0 = Math.min(y0, points[k + 1]);
    y1 = Math.max(y1, points[k + 1]);
  }
  const side = Math.max(x1 - x0, y1 - y0) || 1;
  const cells = new Int16Array(n * n).fill(-1);
  let used = 0;
  let shared = 0;
  for (let k = 0; k < piece.length; k++) {
    const i = Math.min(n - 1, Math.floor(((points[2 * k] - x0) / side) * n));
    const j = Math.min(n - 1, Math.floor(((points[2 * k + 1] - y0) / side) * n));
    const at = j * n + i;
    if (cells[at] === -1) {
      cells[at] = piece[k];
      used++;
    } else if (cells[at] >= 0 && cells[at] !== piece[k]) {
      cells[at] = -2;
      shared++;
    }
  }
  return used ? shared / used : 0;
}

export interface IfsPreset {
  id: string;
  name: string;
  maps: Affine[];
}

const s = similarity;
const T = Math.sqrt(3) / 2;
const TAU = 2 * Math.PI;
/** Coefficients in the unit square, y upwards. */
/** The same map with the picture it acts on moved up by b. */
const raise = (m: Affine, b: number): Affine => ({ ...m, e: m.e - m.b * b, f: m.f + b - m.d * b });

export const IFS_PRESETS: readonly IfsPreset[] = [
  { id: 'gasket', name: 'Sierpiński triangle', maps: [s(0.5, 0, 0, 0), s(0.5, 0, 0.5, 0), s(0.5, 0, 0.25, T / 2)] },
  { id: 'carpet', name: 'Sierpiński carpet', maps: [0, 1, 2, 3, 5, 6, 7, 8].map((k) => s(1 / 3, 0, (k % 3) / 3, Math.floor(k / 3) / 3)) },
  { id: 'koch', name: 'Koch curve', maps: [s(1 / 3, 0, 0, 0), s(1 / 3, Math.PI / 3, 1 / 3, 0), s(1 / 3, -Math.PI / 3, 0.5, T / 3), s(1 / 3, 0, 2 / 3, 0)].map((m) => raise(m, 0.35)) },
  { id: 'dragon', name: 'Dragon', maps: [s(Math.SQRT1_2, Math.PI / 4, 0.22, 0.35), s(Math.SQRT1_2, (3 * Math.PI) / 4, 0.85, 0.35)] },
  { id: 'pentagon', name: 'Five pentagons', maps: Array.from({ length: 5 }, (_, k) => s(0.382, 0, 0.309 + 0.31 * Math.cos(TAU * (k / 5 + 0.25)), 0.309 + 0.31 * Math.sin(TAU * (k / 5 + 0.25)))) },
  { id: 'dust', name: 'Four corners', maps: [s(0.3, 0, 0, 0), s(0.3, 0, 0.7, 0), s(0.3, 0, 0, 0.7), s(0.3, 0, 0.7, 0.7)] },
];

/** Barnsley's fern: the coefficients and chances printed in M. F. Barnsley, Fractals Everywhere (Academic Press, 1988), table III.3. */
export const FERN: readonly { name: string; map: Affine; chance: number }[] = [
  { name: 'the stem', map: { a: 0, b: 0, c: 0, d: 0.16, e: 0, f: 0 }, chance: 0.01 },
  { name: 'everything above the lowest leaves', map: { a: 0.85, b: 0.04, c: -0.04, d: 0.85, e: 0, f: 1.6 }, chance: 0.85 },
  { name: 'the lowest leaf on one side', map: { a: 0.2, b: -0.26, c: 0.23, d: 0.22, e: 0, f: 1.6 }, chance: 0.07 },
  { name: 'the lowest leaf on the other', map: { a: -0.15, b: 0.28, c: 0.26, d: 0.24, e: 0, f: 0.44 }, chance: 0.07 },
];
