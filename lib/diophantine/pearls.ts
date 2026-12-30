/**
 * Ford circles for the room that opens this module, turned into balls: every reduced p/q has a ball
 * of diameter 1/q² standing on the number line at p/q.
 *
 * The room falls towards a number α without end, so nothing here is measured from 0. A fraction p/q is
 * a whole-number vector (p, q), and seen at the scale h (h on the number line is one unit of the room) it is
 *   Q = q√h,   E = (qα − p)/√h.
 * Its ball then has diameter 1/Q² and stands at x = −E/Q from α. Both numbers stay near 1 for the balls
 * that are in view, however small h is, and they add up like the vectors do. So p and q are kept as
 * exact integers, and doubles only ever hold Q and E.
 */
import { cfOfInterval, cfOfRational, convergents, sqrtPeriod, type Fraction } from './cf';
import { numberCF, type NumberId } from './numbers';
import { floorDiv, log10Ratio, ONE, pow10, TWO, ZERO } from './real';

/** Digits of π to work from. It is good for about a thousand pearls. */
const PI_DIGITS = 1000;
/** Decimals added at random below those a visitor can choose */
const RANDOM_DIGITS = 300;
/** A tail this long settles a complete quotient to the last bit */
const TAIL = 45;

interface Convergent extends Fraction {
  lnq: number;
}

/** A number given by its continued fraction, read only as far as it is needed */
export class Goal {
  private terms: bigint[] = [];
  private conv: Convergent[] = [];

  /**
   * `term(n)` is the n-th partial quotient, or null when there are no more. A number known to so many
   * digits can be followed down to the scale h = e^deepest.
   */
  constructor(private readonly term: (n: number) => bigint | null, readonly deepest = -Infinity) {}

  private quotient(n: number): bigint | null {
    while (this.terms.length <= n) {
      const a = this.term(this.terms.length);
      if (a === null) return null;
      this.terms.push(a);
    }
    return this.terms[n];
  }

  /** pₙ/qₙ, starting at n = −1 with 1/0, or null past the end */
  convergent(n: number): Convergent | null {
    if (n < 0) return { p: ONE, q: ZERO, lnq: -Infinity };
    while (this.conv.length <= n) {
      const k = this.conv.length;
      const a = this.quotient(k);
      if (a === null) return null;
      const [one, two] = [this.convergent(k - 1)!, k > 1 ? this.conv[k - 2] : { p: ZERO, q: ONE }];
      const q = k ? a * one.q + (k > 1 ? two.q : ZERO) : ONE;
      const p = k ? a * one.p + (k > 1 ? two.p : ONE) : a;
      this.conv.push({ p, q, lnq: log10Ratio(q, ONE) * Math.LN10 });
    }
    return this.conv[n];
  }

  /** The complete quotient [aₙ; aₙ₊₁, …], infinite when a fraction has come to its end */
  tail(n: number): number {
    let last = n;
    while (last < n + TAIL && this.quotient(last) !== null) last++;
    let x = Infinity;
    for (let k = last - 1; k >= n; k--) x = Number(this.terms[k]) + 1 / x;
    return x;
  }

  /**
   * How far α is from pₙ/qₙ, in diameters of its ball, and positive when α is to the right.
   * This is ±1/(αₙ₊₁ + qₙ₋₁/qₙ). The line at α goes through the ball when it is less than ½ in size.
   */
  miss(n: number): number {
    const [c, before] = [this.convergent(n)!, this.convergent(n - 1)!];
    const size = 1 / (this.tail(n + 1) + Math.exp(before.lnq - c.lnq));
    return n % 2 ? -size : size;
  }

  /** The last convergent whose ball is at least one unit across at the scale h = eˡⁿʰ */
  lastAbove(lnh: number): number {
    let n = 0;
    for (let next = this.convergent(1); next && 2 * next.lnq + lnh <= 0; next = this.convergent(n + 1)) n++;
    return n;
  }

  /** α to k decimals, rounded down, as a whole number of units of 10⁻ᵏ */
  scaled(k: number): bigint {
    let n = 0;
    while (this.convergent(n + 1) && 2 * this.convergent(n)!.lnq < (k + 3) * Math.LN10) n++;
    const { p, q } = this.convergent(n)!;
    return floorDiv(p * pow10(k), q);
  }
}

const listed = (terms: readonly bigint[], digits = Infinity) =>
  new Goal((n) => terms[n] ?? null, (10 - digits) * Math.LN10);
const surd = (n: number) => {
  const { a0, period } = sqrtPeriod(n);
  return new Goal((k) => BigInt(k ? period[(k - 1) % period.length] : a0));
};

export type SpecialId = Extract<NumberId, 'phi' | 'sqrt2' | 'e' | 'pi'>;

/** The golden ratio, √2 and e have patterns that never stop. π is read from its digits. */
export function special(id: SpecialId): Goal {
  if (id === 'phi') return new Goal(() => ONE);
  if (id === 'sqrt2') return surd(2);
  // e = [2; 1, 2, 1, 1, 4, 1, 1, 6, 1, …]
  if (id === 'e') return new Goal((n) => (n === 0 ? TWO : BigInt(n % 3 === 2 ? (2 * (n + 1)) / 3 : 1)));
  return listed(numberCF('pi', PI_DIGITS), PI_DIGITS);
}

export const fractionGoal = ({ p, q }: Fraction): Goal => listed(cfOfRational(p, q));

/** The number `by` units of the room to the right of α. The digits too small to choose are drawn at random. */
export function nudged(goal: Goal, lnh: number, by: number, random: () => number = Math.random): Goal {
  const digits = Math.max(0, Math.ceil(-lnh / Math.LN10)) + 14;
  const step = BigInt(Math.round(by * Math.exp(lnh + digits * Math.LN10)));
  let lo = goal.scaled(digits) + step;
  for (let i = 0; i < RANDOM_DIGITS / 10; i++) lo = lo * pow10(10) + BigInt(Math.floor(random() * 1e10));
  return listed(cfOfInterval({ lo, hi: lo + ONE, scale: pow10(digits + RANDOM_DIGITS) }), digits + RANDOM_DIGITS);
}

/** A fraction as it is seen at some scale */
export interface Seen extends Fraction {
  Q: number;
  E: number;
}

const combine = (u: Seen, v: Seen, k: number): Seen => {
  const K = BigInt(k);
  return { p: v.p - K * u.p, q: v.q - K * u.q, Q: v.Q - k * u.Q, E: v.E - k * u.E };
};

/** Two fractions whose vectors make all the others, chosen short for the box |Q| ≤ wide, |E| ≤ tall */
export function basisAt(goal: Goal, lnh: number, wide: number, tall: number): [Seen, Seen] {
  const n = goal.lastAbove(lnh);
  const [now, before] = [goal.convergent(n)!, goal.convergent(n - 1)!];
  const tail = goal.tail(n + 1);
  const Q = Math.exp(now.lnq + lnh / 2);
  const P = Math.exp(before.lnq + lnh / 2);
  const sign = n % 2 ? -1 : 1;
  // qₙα − pₙ = ±1/(αₙ₊₁qₙ + qₙ₋₁), and the one before is −αₙ₊₁ times that
  let u: Seen = { p: now.p, q: now.q, Q, E: sign / (tail * Q + P) };
  let v: Seen = { p: before.p, q: before.q, Q: P, E: -sign / (Q + P / tail) };
  const dot = (a: Seen, b: Seen) => (a.Q * b.Q) / (wide * wide) + (a.E * b.E) / (tall * tall);
  for (let guard = 0; guard < 200; guard++) {
    if (dot(v, v) < dot(u, u)) [u, v] = [v, u];
    const k = Math.round(dot(u, v) / dot(u, u));
    if (!k) break;
    v = combine(u, v, k);
  }
  return [u, v];
}

/** One ball in view, measured in units of the room */
export interface Pearl {
  /** Which combination of the two basis fractions it is */
  m: number;
  n: number;
  /** Where it stands, from α, and its diameter */
  x: number;
  d: number;
  Q: number;
  /** p and q, odd or even: p mod 2 + 2·(q mod 2). Balls that touch always differ in this. */
  kind: number;
  /**
   * One of the balls it touches, by the ratio of denominators, from 0 up to 1. The others have ratio
   * `mate` + k for whole k. In diameters of this ball they stand at `side`/(mate + k), with diameter 1/(mate + k)².
   */
  mate: number;
  mateKind: number;
  side: 1 | -1;
}

/** Whole numbers r and s with m·s − n·r = 1, or null if m and n share a factor */
function partner(m: number, n: number): [number, number] | null {
  let [a, b, s, t, u, v] = [m, n, 1, 0, 0, 1]; // a = s·m + t·n and b = u·m + v·n
  while (b) {
    const k = Math.round(a / b);
    [a, b, s, t, u, v] = [b, a - k * b, u, v, s - k * u, t - k * v];
  }
  return a === 1 ? [-t, s] : a === -1 ? [t, -s] : null;
}

/** Every ball that stands within `reach` of the middle and is at least `least(x)` across there */
export function pearlsAt(
  basis: readonly [Seen, Seen], reach: number, wide: number, least: (x: number) => number,
): Pearl[] {
  const [u, v] = basis;
  const tall = reach * wide;
  const norm = (a: Seen, b: Seen) => (a.Q * b.Q) / (wide * wide) + (a.E * b.E) / (tall * tall);
  const uu = norm(u, u);
  const uv = norm(u, v);
  const vv = norm(v, v);
  const odd = (w: Seen) => Number(w.p & ONE) + 2 * Number(w.q & ONE);
  const [ku, kv] = [odd(u), odd(v)];
  const mix = (m: number, n: number) => (m & 1 ? ku : 0) ^ (n & 1 ? kv : 0);
  const out: Pearl[] = [];
  // Lattice points in the ellipse around the box
  const most = Math.floor(Math.sqrt((2 * uu) / (uu * vv - uv * uv)));
  for (let n = -most; n <= most; n++) {
    const mid = (-n * uv) / uu;
    const half = Math.sqrt(Math.max(0, (2 - n * n * (vv - (uv * uv) / uu)) / uu));
    for (let m = Math.ceil(mid - half); m <= mid + half; m++) {
      const Q = m * u.Q + n * v.Q;
      if (Q < 1e-9 || Q > wide) continue;
      const x = -(m * u.E + n * v.E) / Q;
      const d = 1 / (Q * Q);
      if (Math.abs(x) > reach + d || d < least(x)) continue;
      const found = partner(m, n);
      if (!found) continue;
      const [r, s] = found;
      const other = r * u.Q + s * v.Q;
      const back = Math.floor(other / Q);
      const E = r * u.E + s * v.E;
      const kind = mix(m, n);
      out.push({
        m, n, x, d, Q, kind,
        mate: Math.max(0, other / Q - back),
        mateKind: mix(r, s) ^ (back & 1 ? kind : 0),
        side: Q * E - other * (m * u.E + n * v.E) > 0 ? -1 : 1,
      });
    }
  }
  return out;
}

/** The exact fraction of a ball in view */
export function fractionOf([u, v]: readonly [Seen, Seen], { m, n }: Pick<Pearl, 'm' | 'n'>): Fraction {
  const [M, N] = [BigInt(m), BigInt(n)];
  return { p: M * u.p + N * v.p, q: M * u.q + N * v.q };
}

/** The two larger balls that p/q fits between, left and right. For a whole number both are 1/0, which has no ball. */
export function betweenWhich(f: Fraction): [Fraction, Fraction] | null {
  if (f.q === ONE) return null;
  const c = convergents(cfOfRational(f.p, f.q));
  const a = c[c.length - 2];
  const b = { p: f.p - a.p, q: f.q - a.q };
  return a.p * b.q < b.p * a.q ? [a, b] : [b, a];
}
