/** Two limits, one after the other: does the order matter? */

export type Double = (m: number, n: number) => number;
export type End = { kind: 'number'; v: number } | { kind: 'infinite'; sign: 1 | -1 } | { kind: 'none' };

const STAGES = [1e5, 1e6, 1e7, 1e8, 1e9];
const climbs = (a: number, b: number) => b > a || b === Infinity;
/**
 * Read a limit off from terms far out. This is a reading and not a proof: the last few stages have
 * to agree, and neighbours of the last stage too, or the answer is "none seen".
 */
export function readLimit(f: (n: number) => number): End {
  const v = STAGES.map(f);
  const near = [1, 2, 3, 7].map((d) => f(STAGES[4] + d));
  const last = v[4];
  if ([...v, ...near].every((x) => x > 1e2) && climbs(v[2], v[3]) && climbs(v[3], v[4])) return { kind: 'infinite', sign: 1 };
  if ([...v, ...near].every((x) => x < -1e2) && climbs(-v[2], -v[3]) && climbs(-v[3], -v[4])) return { kind: 'infinite', sign: -1 };
  const size = Math.max(1, Math.abs(last));
  if (!near.every((x) => Math.abs(x - last) <= 1e-5 * size)) return { kind: 'none' };
  const [d1, d2] = [Math.abs(v[4] - v[3]), Math.abs(v[3] - v[2])];
  if (d1 <= 1e-9 * size || (d1 < 0.5 * d2 && d1 < 1e-2 * size)) {
    // Aitken's step takes off the leading error; whole numbers and halves come out clean
    const change = d2 > 0 && d1 > 0 ? (v[4] - v[3]) ** 2 / (v[4] - v[3] - (v[3] - v[2])) : 0;
    const guess = v[4] - (Number.isFinite(change) ? change : 0);
    const tidy = Math.round(guess * 1e6) / 1e6;
    return { kind: 'number', v: Object.is(tidy, -0) ? 0 : tidy };
  }
  return { kind: 'none' };
}

/** lim over n of (lim over m), and the other way round. */
export function bothWays(a: Double): { mFirst: End; nFirst: End } {
  const outer = (inner: (k: number) => End): End => {
    const ks = [10, 100, 1000, 1e4];
    const ends = [...ks, 10001, 10002, 10003].map(inner);
    if (ends.some((e) => e.kind === 'none')) return { kind: 'none' };
    if (ends.every((e) => e.kind === 'infinite')) return ends[3];
    const v = ends.map((e) => (e.kind === 'number' ? e.v : NaN));
    if (v.some(Number.isNaN)) return { kind: 'none' };
    if (v.slice(4).some((x) => Math.abs(x - v[3]) > 1e-3 * Math.max(1, Math.abs(v[3])))) return { kind: 'none' };
    if (Math.abs(v[3]) > 1e3 && Math.abs(v[3]) > 5 * Math.abs(v[2])) return { kind: 'infinite', sign: v[3] > 0 ? 1 : -1 };
    const tidy = Math.abs(v[3] - v[2]) < 1e-2 * Math.max(1, Math.abs(v[3])) ? Math.round((v[3] + (v[3] - v[2]) / 99) * 1e3) / 1e3 : NaN;
    return Number.isNaN(tidy) ? { kind: 'none' } : { kind: 'number', v: tidy === 0 ? 0 : tidy };
  };
  return { mFirst: outer((n) => readLimit((m) => a(m, n))), nFirst: outer((m) => readLimit((n) => a(m, n))) };
}
export const showEnd = (e: End) => (e.kind === 'number' ? String(e.v).replace('-', '−') : e.kind === 'infinite' ? (e.sign > 0 ? '∞' : '−∞') : 'none seen');

/** A staircase with n steps along a curve given at n + 1 corners: across, then up. */
export function staircase(x: ArrayLike<number>, y: ArrayLike<number>): { points: [number, number][]; length: number } {
  const points: [number, number][] = [[x[0], y[0]]];
  let length = 0;
  for (let k = 1; k < x.length; k++) {
    points.push([x[k], y[k - 1]], [x[k], y[k]]);
    length += Math.abs(x[k] - x[k - 1]) + Math.abs(y[k] - y[k - 1]);
  }
  return { points, length };
}

/** Four ways for a unit of area to vanish while the function goes to 0 at every point. */
export const RUNAWAYS = [
  { id: 'spike', name: 'Spike', height: (n: number) => 2 * n, at: (n: number): [number, number] => [0, 1 / n], home: [0, 1] },
  { id: 'spread', name: 'Pancake', height: (n: number) => 1 / n, at: (n: number): [number, number] => [0, n], home: [0, 20] },
  { id: 'slide', name: 'Runaway', height: () => 1, at: (n: number): [number, number] => [n, n + 1], home: [0, 20] },
] as const;
