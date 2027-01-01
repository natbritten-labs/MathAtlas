/**
 * Two skies. The first holds algebraic numbers, each one once, under its simplest equation. In the second every
 * star z has gone to e^z. Lindemann proved in 1882 that no star of the second falls on a star of the first, apart
 * from 1, where 0 lands.
 */
import { type Ball, Reals } from './ball';
import { combine, huntRelation } from './lattice';
import { rootsOf, trim } from './sky';

/** For each degree, how large each number in the equation may be, constant term first */
export type Plan = readonly (readonly number[])[];
export const WIDE: Plan = [[40, 40], [124, 24, 9], [7, 7, 7, 7], [3, 3, 3, 3, 3], [2, 2, 2, 2, 2, 2], [1, 1, 1, 1, 1, 1, 1]];
export const SMALL: Plan = [[30, 30], [90, 16, 5], [5, 5, 5, 5], [3, 3, 3, 3, 3], [1, 1, 1, 1, 1, 1]];

export interface TwoSkies {
  count: number;
  /** x, y of each star z, the simplest equation first. The first star is 0. */
  from: Float64Array;
  /** x, y of e^z */
  to: Float64Array;
  /** The equation of a star is in `polys` from `start` on, constant term first, `degree` + 1 numbers */
  degree: Uint8Array;
  start: Uint32Array;
  polys: Int8Array;
  /** The sizes of all the numbers in the equation added up, and the degree: the smaller, the brighter the star */
  burden: Uint8Array;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** Every equation within the limits: first number positive, no common factor, and no zero at the end except for x = 0 */
export function* equations(limits: readonly number[]): Generator<number[]> {
  const n = limits.length - 1;
  const c = limits.map((l) => -l);
  c[n] = 1;
  for (;;) {
    if ((c[0] || (n === 1 && c[1] === 1)) && c.reduce(gcd, 0) === 1) yield c.slice();
    let k = 0;
    while (k <= n && c[k] === limits[k]) {
      c[k] = k === n ? 1 : -limits[k];
      k++;
    }
    if (k > n) return;
    c[k]++;
  }
}

/** Whether a whole-number polynomial without common factor has no whole-number factor of smaller degree, given its roots */
export function irreducible(c: ArrayLike<number>, n: number, roots: ArrayLike<number>): boolean {
  if (n < 2) return true;
  // A factor is made from some of the roots, and its leading coefficient divides that of c. So that leading
  // coefficient times the product of (x − root) has whole coefficients, and then long division decides exactly.
  const [re, im] = [new Float64Array(n + 1), new Float64Array(n + 1)];
  for (let some = 1; some < 1 << n; some++) {
    let size = 0;
    let sum = 0;
    for (let k = 0; k < n; k++) if ((some >> k) & 1) { size++; sum += roots[2 * k + 1]; }
    if (2 * size > n || Math.abs(sum) > 1e-7) continue;
    re.fill(0);
    im.fill(0);
    re[0] = c[n];
    let at = 0;
    for (let k = 0; k < n; k++) {
      if (!((some >> k) & 1)) continue;
      const [x, y] = [roots[2 * k], roots[2 * k + 1]];
      at++;
      for (let j = at; j >= 0; j--) {
        const [a, b] = [j ? re[j - 1] : 0, j ? im[j - 1] : 0];
        [re[j], im[j]] = [a - (re[j] * x - im[j] * y), b - (re[j] * y + im[j] * x)];
      }
    }
    let whole = true;
    for (let j = 0; j <= size && whole; j++) whole = Math.abs(re[j] - Math.round(re[j])) < 1e-5 && Math.abs(im[j]) < 1e-5;
    if (whole && divides(Array.from(re.subarray(0, size + 1), Math.round), c, n)) return false;
  }
  return true;
}

/** Whether g, freed from its common factor, divides c without remainder. Only whole numbers. */
function divides(g: number[], c: ArrayLike<number>, n: number): boolean {
  const common = g.reduce(gcd, 0);
  const d = g.map((v) => v / common);
  const rest = Array.from({ length: n + 1 }, (_, k) => c[k]);
  const m = d.length - 1;
  for (let k = n; k >= m; k--) {
    const q = rest[k] / d[m];
    if (!Number.isInteger(q)) return false;
    for (let j = 0; j <= m; j++) rest[k - m + j] -= q * d[j];
  }
  return rest.every((v) => v === 0);
}

/** A root once more by Newton's method, until only rounding is left */
function polish(c: readonly number[], x: number, y: number): [number, number] {
  for (let round = 0; round < 3; round++) {
    let [fr, fi, dr, di] = [0, 0, 0, 0];
    for (let k = c.length - 1; k >= 0; k--) {
      [dr, di] = [dr * x - di * y + fr, dr * y + di * x + fi];
      [fr, fi] = [fr * x - fi * y + c[k], fr * y + fi * x];
    }
    const s = dr * dr + di * di;
    x -= (fr * dr + fi * di) / s;
    y -= (fi * dr - fr * di) / s;
  }
  return [x, y];
}

/** Every solution of every equation in the plan. Equations that fall apart into smaller ones are left out, so each number comes once. */
export function gather(plan: Plan): TwoSkies {
  const found: { c: number[]; x: number; y: number; burden: number }[] = [];
  for (const limits of plan) {
    const n = limits.length - 1;
    for (const c of equations(limits)) {
      const z = rootsOf(c);
      if (!z || !irreducible(c, n, z)) continue;
      const burden = c.reduce((sum, v) => sum + Math.abs(v), n);
      for (let k = 0; k < n; k++) {
        const real = Math.abs(z[2 * k + 1]) < 1e-9;
        const [x, y] = polish(c, z[2 * k], real ? 0 : z[2 * k + 1]);
        found.push({ c, x, y, burden });
      }
    }
  }
  found.sort((a, b) => a.burden - b.burden);
  const count = found.length;
  const sky: TwoSkies = {
    count, from: new Float64Array(2 * count), to: new Float64Array(2 * count), degree: new Uint8Array(count), start: new Uint32Array(count),
    polys: new Int8Array(found.reduce((sum, s) => sum + s.c.length, 0)), burden: new Uint8Array(count),
  };
  let at = 0;
  found.forEach(({ c, x, y, burden }, i) => {
    sky.from.set([x, y], 2 * i);
    sky.to.set(travel(x, y, 1), 2 * i);
    sky.degree[i] = c.length - 1;
    sky.burden[i] = burden;
    sky.start[i] = at;
    sky.polys.set(c, at);
    at += c.length;
  });
  return sky;
}
export const equationOf = (sky: TwoSkies, i: number): number[] => Array.from(sky.polys.subarray(sky.start[i], sky.start[i] + sky.degree[i] + 1));

/**
 * Where a star is while the sky winds: z at t = 0 and e^z at t = 1, by way of t + (e^(tz) − 1) / t. The flat sheet bends
 * round a centre that comes in from far on the left. The map has no singular point, and turns no piece of the sheet over.
 */
export function travel(x: number, y: number, t: number): [number, number] {
  if (t === 1) return [Math.exp(x) * Math.cos(y), Math.exp(x) * Math.sin(y)];
  if (t < 1e-6) return [x + t, y];
  // e^(a + ib) − 1, without losing digits when it is small
  const [a, b] = [Math.expm1(t * x), Math.sin((t * y) / 2)];
  const swell = Math.exp(t * x);
  return [t + (a - 2 * swell * b * b) / t, (swell * Math.sin(t * y)) / t];
}

/** Points in square boxes, to find the nearest one fast */
function boxes(at: Float64Array, wide: number) {
  const side = Math.ceil(32 / wide);
  const cell = (v: number) => Math.floor((v + 16) / wide);
  const first = new Int32Array(side * side).fill(-1);
  const next = new Int32Array(at.length / 2).fill(-1);
  for (let i = 0; i < next.length; i++) {
    const [u, v] = [cell(at[2 * i]), cell(at[2 * i + 1])];
    if (u < 0 || v < 0 || u >= side || v >= side) continue;
    next[i] = first[v * side + u];
    first[v * side + u] = i;
  }
  /** The nearest point closer than one box, or −1 */
  return (x: number, y: number): [number, number] => {
    let [best, gap] = [-1, wide * wide];
    for (let v = Math.max(0, cell(y) - 1); v <= Math.min(side - 1, cell(y) + 1); v++) {
      for (let u = Math.max(0, cell(x) - 1); u <= Math.min(side - 1, cell(x) + 1); u++) {
        for (let i = first[v * side + u]; i >= 0; i = next[i]) {
          const d = (at[2 * i] - x) ** 2 + (at[2 * i + 1] - y) ** 2;
          if (d < gap) [best, gap] = [i, d];
        }
      }
    }
    return [best, Math.sqrt(gap)];
  };
}

export interface Miss {
  /** The star that travelled, and the star of the first sky that it almost hits */
  z: number;
  near: number;
  gap: number;
}
/** For every travelled star the nearest star of the first sky, if there is one closer than `within` */
export function misses(sky: TwoSkies, within: number): Miss[] {
  const nearest = boxes(sky.from, within);
  const out: Miss[] = [];
  for (let i = 0; i < sky.count; i++) {
    const [near, gap] = nearest(sky.to[2 * i], sky.to[2 * i + 1]);
    if (near >= 0) out.push({ z: i, near, gap });
  }
  return out;
}

export interface Neighbour {
  /** Constant term first */
  poly: bigint[];
  /** From the number to the star, in units of 10^−depth. The mirror image (x, −y) is a star too. */
  x: number;
  y: number;
}
/**
 * Stars of degree at most 4 round a real number that is no star, within about 10^−depth of it, the simplest first. With
 * u for the way from the number, each polynomial is a + bu + cu² as far as it matters. A lattice finds those for which a, bu and
 * cu² are all of one size, and then the two solutions may lie on either side of the real line as well as on it.
 */
export function starsAround(number: (R: Reals) => Ball, depth: number, most: number): Neighbour[] {
  const R = Reals.forDigits(3 * depth + 40);
  const x = number(R);
  const whole = BigInt(Math.round(10 ** (depth % 1) * 1e9));
  const scale = R.ratio(BigInt(1e9), whole * BigInt(10) ** BigInt(Math.floor(depth)));
  const powers = [R.int(1)];
  for (let k = 1; k <= 4; k++) powers.push(R.mul(powers[k - 1], x));
  const zero = R.int(0);
  const value = powers.map((v) => R.complex(v));
  const slope = powers.map((_, k) => R.complex(k ? R.mul(R.scale(powers[k - 1], BigInt(k)), scale) : zero));
  const bend = powers.map((_, k) => R.complex(k > 1 ? R.scale(powers[k - 2], BigInt((k * (k - 1)) / 2)) : zero));
  const { rows } = huntRelation(R, value.map((v, k) => ({ re: v.re, im: slope[k].re })), 2 * depth);
  const size = (c: readonly bigint[]) => c.reduce((sum, v) => sum + Math.abs(Number(v)), 0);
  const unit = 10 ** depth;
  const found: (Neighbour & { size: number })[] = [];
  const seen = new Set<string>();
  const visit = (k: number, sum: bigint[]) => {
    if (k < 4) {
      for (let j = k ? -2 : 0; j <= 2; j++) visit(k + 1, sum.map((v, i) => v + BigInt(j) * rows[k][i]));
      return;
    }
    const poly = trim(sum);
    if (poly.length < 3 || seen.has(poly.join())) return;
    seen.add(poly.join());
    const [a, b, c] = [value, slope, bend].map((xs) => combine(R, poly, xs.slice(0, poly.length)).re);
    // a grows by 10^(2 depth) and b by 10^depth, so that u is measured in units of the window
    const [p, q, r] = [R.toNumber(a) * unit * unit, R.toNumber(b) * unit * unit, R.toNumber(c)];
    const roots = rootsOf([p, q, r]);
    if (!roots) return;
    for (const at of [0, 2]) if (roots[at + 1] >= 0 && Math.hypot(roots[at], roots[at + 1]) < 1.6) found.push({ poly, x: roots[at], y: roots[at + 1], size: size(poly) });
  };
  visit(0, powers.map(() => BigInt(0)));
  return found.sort((a, b) => a.size - b.size).slice(0, most).map(({ poly, x: u, y }) => ({ poly, x: u, y }));
}
