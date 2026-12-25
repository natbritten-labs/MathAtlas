/**
 * Graphs magnified far beyond the 16 digits of ordinary arithmetic. The centre of the view is a
 * whole multiple of 2^−BITS, so it is exact. Heights are measured from the height at the centre,
 * term by term, so nothing is lost to cancellation however small the window is.
 */
import type { Expr } from '@/lib/calculus/expr';
import { enclose, type Enclosure } from './digits';
import { exact, floorDiv, fractionsBetween, q, toNumber, type Q } from './rational';

export const BITS = 760;
/** 10^−150 across: far enough to be sure, with room to spare for squares in double arithmetic. */
export const DEEPEST = 150;
const ZERO = BigInt(0);
const ONE = BigInt(1);
const UNIT = ONE << BigInt(BITS);

export type Spot = bigint;
export const spot = (v: Q): Spot => floorDiv(v.n * UNIT, v.d);
export const spotOf = (x: number): Spot => spot(exact(x));
export const spotQ = (s: Spot): Q => q(s, UNIT);
export const spotNumber = (s: Spot) => toNumber({ n: s, d: UNIT });
/** Move by a distance that may be far too small to add in doubles. */
export const shift = (s: Spot, dx: number): Spot => s + spotOf(dx);

export interface Strip {
  /** Offsets from the centre, in units of the half-width: −1 to 1. */
  t: Float64Array;
  /** f(centre + t·half) − f(centre). */
  y: Float64Array;
}

/** a^k·wave(b^k·x) summed over k: a cosine gives Weierstrass's function, a tent Takagi's. */
export interface RoughSum {
  a: number;
  b: number;
  wave: 'cosine' | 'tent';
}
export const WEIERSTRASS: RoughSum = { a: 0.5, b: 3, wave: 'cosine' };
export const TAKAGI: RoughSum = { a: 0.5, b: 2, wave: 'tent' };

/** How f(x + h) − f(x) shrinks: like |h| to this power, when a·b ≥ 1. */
export const roughness = ({ a, b }: RoughSum) => Math.min(1, -Math.log(a) / Math.log(b));

const PI = Math.PI;
/** The tent wave: distance to the nearest whole number. u is the signed distance from the nearest multiple of ½. */
function tentStep(peak: boolean, u: number, d: number): number {
  // move to v = u + d measured from the same kink; near it the tent is |v| at a whole number, ½ − |v| at a half
  const v = u + d;
  if (Math.abs(v) <= 0.5) {
    const change = u >= 0 === v >= 0 ? (u >= 0 ? d : -d) : Math.abs(v) - Math.abs(u);
    return peak ? -change : change;
  }
  const s = (x: number) => Math.abs(x - Math.round(x));
  const from = peak ? 0.5 : 0;
  return s(from + v) - s(from + u);
}

export function roughStrip({ a, b, wave }: RoughSum, centre: Spot, half: number, count: number): Strip {
  const t = Float64Array.from({ length: count }, (_, i) => -1 + (2 * i) / (count - 1));
  const y = new Float64Array(count);
  // terms smaller than a thousandth of what the window shows change nothing that can be seen
  const seen = Math.min(half, 1) ** roughness({ a, b, wave });
  const period = UNIT << ONE;
  let c = ((centre % period) + period) % period;
  const B = BigInt(b);
  for (let k = 0, size = 1, speed = 1; k < 4000 && size > 1e-5 * seen && speed * half < 1e14; k++, size *= a, speed *= b) {
    if (wave === 'cosine') {
      const phase = PI * toNumber({ n: c, d: UNIT });
      const [s, cs] = [Math.sin(phase), Math.cos(phase)];
      for (let i = 0; i < count; i++) {
        // cos(p + d) − cos p = −cos p·2 sin²(d/2) − sin p·sin d
        const d = PI * speed * half * t[i];
        const h = Math.sin(d / 2);
        y[i] -= size * (2 * cs * h * h + s * Math.sin(d));
      }
    } else {
      const twice = c * BigInt(2);
      const near = floorDiv(twice + (UNIT >> ONE), UNIT);
      const u = toNumber({ n: twice - near * UNIT, d: UNIT << ONE });
      const peak = near % BigInt(2) !== ZERO;
      for (let i = 0; i < count; i++) y[i] += size * tentStep(peak, u, speed * half * t[i]);
    }
    c = (c * B) % period;
  }
  return { t, y };
}

/** The height itself, in ordinary precision, for drawing the whole curve. */
export function roughValue({ a, b, wave }: RoughSum, x: number, terms = 60): number {
  let s = 0;
  for (let k = 0, size = 1, speed = 1; k < terms && size > 1e-9 && speed < 1e13; k++, size *= a, speed *= b) {
    s += size * (wave === 'cosine' ? Math.cos(PI * speed * x) : Math.abs(speed * x - Math.round(speed * x)));
  }
  return s;
}

/** Any typed formula, each point computed with enough digits for the window. NaN where it has no value. */
export function formulaStrip(e: Expr, centre: Spot, half: number, count: number): Strip & { value: Enclosure | null } {
  const need = Math.min(BITS, 90 + Math.ceil(-2.2 * Math.log2(Math.min(1, half))));
  const at = (s: Spot): Enclosure | null => {
    try {
      return enclose(e, need, { lo: s, hi: s, bits: BITS });
    } catch {
      return null;
    }
  };
  const t = Float64Array.from({ length: count }, (_, i) => -1 + (2 * i) / (count - 1));
  const y = new Float64Array(count).fill(NaN);
  const base = at(centre);
  const from = base ? base.lo + base.hi : null;
  const D = ONE << BigInt(need + 1);
  const points = Array.from(t, (s) => at(shift(centre, s * half)));
  // where the centre itself has no value, measure from 0
  points.forEach((p, i) => {
    if (p) y[i] = toNumber({ n: p.lo + p.hi - (from ?? ZERO), d: D });
  });
  return { t, y, value: base };
}

/** What the same picture looks like when every value is an ordinary double. */
export function doubleStrip(f: (x: number) => number, centre: number, half: number, count: number): Strip {
  const t = Float64Array.from({ length: count }, (_, i) => -1 + (2 * i) / (count - 1));
  const base = f(centre);
  return { t, y: Float64Array.from(t, (s) => f(centre + s * half) - base) };
}

/** The straight line that fits best, and how far the graph strays from it, as a share of the graph's height or of the width of the window, whichever is larger. */
export function straightness({ t, y }: Strip, half = 0): { slope: number; bend: number } {
  let [n, st, sy, stt, sty] = [0, 0, 0, 0, 0];
  for (let i = 0; i < t.length; i++) {
    if (!Number.isFinite(y[i])) continue;
    n++;
    st += t[i];
    sy += y[i];
    stt += t[i] * t[i];
    sty += t[i] * y[i];
  }
  const det = n * stt - st * st;
  if (n < 3 || !(det > 0)) return { slope: NaN, bend: NaN };
  const slope = (n * sty - st * sy) / det;
  const mid = (sy - slope * st) / n;
  let [lo, hi, off] = [Infinity, -Infinity, 0];
  for (let i = 0; i < t.length; i++) {
    if (!Number.isFinite(y[i])) continue;
    lo = Math.min(lo, y[i]);
    hi = Math.max(hi, y[i]);
    off = Math.max(off, Math.abs(y[i] - mid - slope * t[i]));
  }
  return { slope, bend: hi > lo ? off / Math.max(hi - lo, 2 * half) : 0 };
}

/**
 * Thomae's function: 1/q at a fraction p/q in lowest terms, 0 at every irrational. The fractions in the
 * window tall enough to be seen, tallest at height 1.
 */
export function popcorn(centre: Spot, half: number, detail = 60): { peaks: { t: number; h: number; x: Q }[]; tallest: Q | null; complete: boolean } {
  const w = spotOf(half);
  const [lo, hi] = [{ n: centre - w, d: UNIT }, { n: centre + w, d: UNIT }];
  // the smallest denominator present, found by doubling
  let most = BigInt(1);
  let found = fractionsBetween(lo, hi, most, 50);
  while (!found.list.length) {
    most *= BigInt(2);
    found = fractionsBetween(lo, hi, most, 400);
  }
  const first = found.list.reduce((a, b) => (b.d < a.d ? b : a));
  const all = fractionsBetween(lo, hi, first.d * BigInt(detail), 6000);
  return {
    peaks: all.list.map((x) => ({ x, t: toNumber({ n: x.n * UNIT - centre * x.d, d: x.d * w }), h: toNumber({ n: first.d, d: x.d }) })),
    tallest: first,
    complete: all.complete,
  };
}
