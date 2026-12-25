import type { Rng } from './random';

/** Sequences ruled by their last few terms, and what decides how fast they grow. */

export type Complex = readonly [number, number];

/** The rule a(n) = c₁ a(n − 1) + c₂ a(n − 2) + … whose characteristic roots are these. Roots off the axis must come with their mirror images. */
export function ruleFromRoots(roots: readonly Complex[]): number[] {
  // Multiply out ∏ (x − r), highest power first.
  let p: [number, number][] = [[1, 0]];
  for (const [a, b] of roots) {
    const next: [number, number][] = [...p.map(([x, y]): [number, number] => [x, y]), [0, 0]];
    p.forEach(([x, y], i) => {
      next[i + 1][0] -= x * a - y * b;
      next[i + 1][1] -= x * b + y * a;
    });
    p = next;
  }
  return p.slice(1).map(([x]) => (x === 0 ? 0 : -x));
}

/** Terms 0 to n from the first few and the rule. */
export function runRule(rule: readonly number[], start: readonly number[], n: number): number[] {
  const a = start.slice(0, rule.length);
  for (let i = a.length; i <= n; i++) a.push(rule.reduce((s, c, k) => s + c * a[i - 1 - k], 0));
  return a.slice(0, n + 1);
}

/* Strips covered with tiles. colours[l] is the number of kinds of tile of length l + 1. */

export function stripCounts(colours: readonly number[], n: number): bigint[] {
  const f = [BigInt(1)];
  for (let m = 1; m <= n; m++) f.push(colours.reduce((s, c, l) => (m > l ? s + BigInt(c) * f[m - l - 1] : s), BigInt(0)));
  return f;
}

export interface Tile {
  length: number;
  colour: number;
}

/** Every covering of a strip, sorted by its last tile. */
export function allStrips(colours: readonly number[], n: number): Tile[][] {
  if (n === 0) return [[]];
  return colours.flatMap((c, l) => (l + 1 > n ? [] : Array.from({ length: c }, (_, colour) => allStrips(colours, n - l - 1).map((s) => [...s, { length: l + 1, colour }])).flat()));
}

/** The positive number x with Σ c_l x^(−l) = 1: the factor by which each extra cell multiplies the count in the long run. 0 when there are no tiles. */
export function stripGrowth(colours: readonly number[]): number {
  if (colours.every((c) => c === 0)) return 0;
  const f = (x: number) => colours.reduce((s, c, l) => s + c * x ** -(l + 1), 0) - 1;
  let [lo, hi] = [1e-3, 1 + colours.reduce((a, b) => a + b, 0)];
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The share of tiles of each length in a long random strip: c_l x^(−l), which sum to 1 by the choice of x. */
export const tileShares = (colours: readonly number[]): number[] => {
  const x = stripGrowth(colours);
  return colours.map((c, l) => (x ? c * x ** -(l + 1) : 0));
};

/** A covering of a strip, all equally likely, or null when there is none. */
export function randomStrip(colours: readonly number[], n: number, rng: Rng): Tile[] | null {
  // Ways to finish, scaled at every step to keep them ordinary numbers.
  const x = stripGrowth(colours) || 1;
  const f = [1];
  for (let m = 1; m <= n; m++) f.push(colours.reduce((s, c, l) => (m > l ? s + c * f[m - l - 1] * x ** -(l + 1) : s), 0));
  if (!(f[n] > 0)) return null;
  const out: Tile[] = [];
  for (let left = n; left > 0; ) {
    let u = rng() * f[left];
    let pick = -1;
    for (let l = 0; l < colours.length && l < left; l++) {
      const w = colours[l] * f[left - l - 1] * x ** -(l + 1);
      if (!(w > 0)) continue;
      pick = l;
      if (u < w) break;
      u -= w;
    }
    out.push({ length: pick + 1, colour: Math.floor(rng() * colours[pick]) });
    left -= pick + 1;
  }
  return out;
}

/* One coefficient of a function from its values on a circle. */

export interface Around {
  /** f(z) / zⁿ at equally spaced points of the circle, and their average. */
  loop: [number, number][];
  mean: [number, number];
}

/** Cauchy's formula: the average of f(z) / zⁿ round a circle about 0 is the n-th coefficient, as long as no singularity lies inside. */
export function aroundCircle(f: (z: Complex) => Complex, n: number, radius: number, points = 1440): Around {
  const loop: [number, number][] = [];
  let [sx, sy] = [0, 0];
  for (let i = 0; i < points; i++) {
    // Half a step off the axis, so that a pole on it is never hit head on.
    const t = (2 * Math.PI * (i + 0.5)) / points;
    const [u, v] = f([radius * Math.cos(t), radius * Math.sin(t)]);
    const [c, s] = [Math.cos(n * t), -Math.sin(n * t)];
    const k = radius ** -n;
    const w: [number, number] = [(u * c - v * s) * k, (u * s + v * c) * k];
    loop.push(w);
    sx += w[0];
    sy += w[1];
  }
  return { loop, mean: [sx / points, sy / points] };
}
