/** Lindemann's step from e to π, for numbers that pretend to be π, and exact circle-squaring recipes. */
import { add, cx, exp, mul, type Complex, sub } from '@/lib/complex/arithmetic';
import { rootsOf } from './sky';

export interface Pretender {
  id: string;
  label: string;
  value: number;
  /** A whole-number polynomial with i × value as a root, constant term first. */
  poly: readonly number[];
}
export const PRETENDERS: readonly Pretender[] = [
  { id: 'cube', label: '∛31', value: Math.cbrt(31), poly: [961, 0, 0, 0, 0, 0, 1] },
  { id: 'root', label: '√10', value: Math.sqrt(10), poly: [10, 0, 1] },
  { id: 'archimedes', label: '22/7', value: 22 / 7, poly: [484, 0, 49] },
  { id: 'sum', label: '√2 + √3', value: Math.SQRT2 + Math.sqrt(3), poly: [1, 0, 10, 0, 1] },
  { id: 'kochanski', label: '√(40/3 − 2√3)', value: Math.sqrt(40 / 3 - 2 * Math.sqrt(3)), poly: [1492, 0, 240, 0, 9] },
];

export interface Lindemann {
  thetas: Complex[];
  /** All sums of some of the θ, one for each subset. */
  sums: Complex[];
  /** How many of the sums are zero. */
  zeros: number;
  /** The product of all 1 + e^θ, which is also the sum of e^β over the sums β. It would be 0 for the real π. */
  product: Complex;
  /** log₁₀ of the bound on the small side of the squeeze, for a prime (or any size) p. */
  logBound: (p: number) => number;
  /** Where the bound peaks, and where it falls below 1. */
  peak: number;
  crossing: number;
}

const TINY = 1e-7;
const LOG10 = Math.LN10;
/** log₁₀ (p − 1)! for real p, by Stirling's series. */
const logFactorial = (p: number) => (p < 8 ? Math.log10([1, 1, 1, 2, 6, 24, 120, 720][Math.floor(p)]) : ((p - 0.5) * Math.log(p) - p + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * p)) / LOG10);

export function lindemann(q: Pretender): Lindemann {
  const d = q.poly.length - 1;
  const z = rootsOf(q.poly)!;
  const thetas = Array.from({ length: d }, (_, k) => cx(z[2 * k], z[2 * k + 1]));
  const sums = Array.from({ length: 2 ** d }, (_, m) => thetas.reduce((s, t, k) => ((m >> k) & 1 ? add(s, t) : s), cx(0)));
  const nonzero = sums.filter((b) => Math.hypot(b.re, b.im) > TINY);
  const product = thetas.reduce((s, t) => mul(s, add(cx(1), exp(t))), cx(1));
  const lead = Math.log10(q.poly[d]);
  // A whole-number polynomial whose roots are the nonzero sums: some power of the leading coefficient times Π(x − β).
  const c = lead === 0 ? 0 : d === 2 ? lead : 4 * lead;
  const r = nonzero.length;
  let [most, far, weight] = [-Infinity, 0, 0];
  for (const b of nonzero) {
    const size = Math.hypot(b.re, b.im);
    far = Math.max(far, size);
    weight += size * Math.exp(Math.max(0, b.re));
    for (let k = 0; k <= 60; k++) {
      const at = cx((b.re * k) / 60, (b.im * k) / 60);
      let l = c;
      for (const a of nonzero) {
        const e = sub(at, a);
        l += Math.log10(Math.max(1e-9, Math.hypot(e.re, e.im)));
      }
      most = Math.max(most, l);
    }
  }
  const slope = r * c + most + Math.log10(far);
  const logBound = (p: number) => Math.log10(weight) - c - Math.log10(far) + p * slope - logFactorial(p);
  const peak = Math.max(1, 10 ** slope);
  let [lo, hi] = [peak, peak * 4 + 20];
  while (logBound(hi) > 0) hi *= 2;
  for (let k = 0; k < 80; k++) {
    const m = (lo + hi) / 2;
    if (logBound(m) > 0) lo = m;
    else hi = m;
  }
  return { thetas, sums, zeros: sums.length - r, product, logBound, peak, crossing: hi };
}

/* ------------------------------------------------------------ squaring the circle, nearly */

export interface Recipe {
  id: string;
  label: string;
  who: string;
  value: number;
}
export const RECIPES: readonly Recipe[] = [
  { id: '22/7', label: '22/7', who: 'Archimedes gave this as an upper limit in the third century BC.', value: 22 / 7 },
  { id: 'roots', label: '√2 + √3', who: 'A simple sum of two square roots.', value: Math.SQRT2 + Math.sqrt(3) },
  { id: 'kochanski', label: '√(40/3 − 2√3)', who: 'Adam Kochański published a ruler-and-compass drawing for this in 1685.', value: Math.sqrt(40 / 3 - 2 * Math.sqrt(3)) },
  { id: '355/113', label: '355/113', who: 'Zu Chongzhi knew this fraction in the fifth century. Srinivasa Ramanujan drew it with ruler and compass in 1913.', value: 355 / 113 },
  { id: 'ramanujan', label: '(2143/22)^(1/4)', who: 'Ramanujan published this one in 1914. A fourth root is a square root of a square root, so ruler and compass can do it.', value: (2143 / 22) ** 0.25 },
];

/* ------------------------------------------------------------ two kinds of point on the circle */

export interface RationalPoint {
  a: number;
  b: number;
  c: number;
  angle: number;
}
/** Points (a/c, b/c) on the unit circle with whole a, b and c up to a limit. */
export function rationalPoints(limit: number): RationalPoint[] {
  const out: RationalPoint[] = [];
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
  for (let c = 1; c <= limit; c++) {
    for (let a = 0; a <= c; a++) {
      const b = Math.round(Math.sqrt(c * c - a * a));
      if (a * a + b * b !== c * c || gcd(gcd(a, b), c) !== 1) continue;
      for (const s of a ? [1, -1] : [1]) for (const t of b ? [1, -1] : [1]) out.push({ a: s * a, b: t * b, c, angle: Math.atan2(t * b, s * a) });
    }
  }
  return out.sort((p, q) => p.angle - q.angle);
}
/** The closest pair of a whole-radian step n = 1…steps and a rational point. */
export function closestPair(steps: number, points: readonly RationalPoint[]): { n: number; point: RationalPoint; gap: number } {
  let best = { n: 1, point: points[0], gap: Infinity };
  for (let n = 1; n <= steps; n++) {
    let a = n % (2 * Math.PI);
    if (a > Math.PI) a -= 2 * Math.PI;
    let [lo, hi] = [0, points.length];
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (points[m].angle < a) lo = m + 1;
      else hi = m;
    }
    for (const k of [lo - 1, lo]) {
      const p = points[(k + points.length) % points.length];
      let gap = Math.abs(p.angle - a);
      gap = Math.min(gap, 2 * Math.PI - gap);
      if (gap < best.gap) best = { n, point: p, gap };
    }
  }
  return best;
}
