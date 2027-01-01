/**
 * The p-adic integers drawn as wheels within wheels.
 *
 * A wheel of radius 1 carries p round medallions of radius `ratio`, their middles `out` from its own.
 * Medallion d sits d steps round, a step being 1/p of a turn, and it is a copy of the whole wheel turned by
 * those same d steps. So with R one step and e the direction of medallion 0, the number with digits d₀, d₁, d₂ …
 * (last digit first) lies at
 *
 *     place(d₀, d₁, d₂ …) = R^d₀ ( out·e + ratio·place(d₁, d₂ …) ).
 *
 * Because each medallion is turned along with its place, one step of the whole wheel carries every number x
 * whose last digit is not p − 1 exactly to x + 1. The medallion of the others arrives in the place of digit 0,
 * and there it must itself make one step within its own frame, and so on inwards: that is the carry.
 * Adding any p-adic integer s works the same way: a wheel at depth k makes sₖ steps, and one more if a carry comes in.
 */

export type Prime = 2 | 3 | 5 | 7;
export const PRIMES: Prime[] = [2, 3, 5, 7];

export const SHAPE: Record<Prime, { ratio: number; out: number }> = {
  2: { ratio: 0.4, out: 0.52 },
  3: { ratio: 0.38, out: 0.55 },
  5: { ratio: 0.325, out: 0.605 },
  7: { ratio: 0.265, out: 0.665 },
};

/** Angle of medallion 0 in the whole disc: straight up. The digits then go round clockwise. */
export const TOP = Math.PI / 2;
const stepOf = (p: number) => (-2 * Math.PI) / p;

/** A fraction in lowest terms, with the bottom positive */
export interface Fraction { top: bigint; under: bigint }

const ZERO = BigInt(0);
const ONE = BigInt(1);
const gcd = (a: bigint, b: bigint): bigint => (b === ZERO ? (a < ZERO ? -a : a) : gcd(b, a % b));
const mod = (a: bigint, m: bigint) => ((a % m) + m) % m;

export function fraction(top: bigint | number, under: bigint | number = 1): Fraction {
  let [a, b] = [BigInt(top), BigInt(under)];
  if (b < ZERO) [a, b] = [-a, -b];
  const g = gcd(a, b);
  return { top: a / g, under: b / g };
}
export const plus = (x: Fraction, y: Fraction) => fraction(x.top * y.under + y.top * x.under, x.under * y.under);
export const minus = (x: Fraction, y: Fraction) => plus(x, { top: -y.top, under: y.under });
export const times = (x: Fraction, k: number) => fraction(x.top * BigInt(k), x.under);
export const same = (x: Fraction, y: Fraction) => x.top === y.top && x.under === y.under;
export const written = (x: Fraction) => `${x.top < ZERO ? '−' : ''}${x.top < ZERO ? -x.top : x.top}${x.under === ONE ? '' : `/${x.under}`}`;

/** Reads “12”, “-7” or “3/4”. Null if it is none of these. */
export function readNumber(text: string): Fraction | null {
  const found = /^([-−]?)\s*(\d{1,15})(?:\s*\/\s*(\d{1,15}))?$/.exec(text.trim());
  if (!found || (found[3] && BigInt(found[3]) === ZERO)) return null;
  return fraction(BigInt(found[2]) * BigInt(found[1] ? -1 : 1), BigInt(found[3] ?? 1));
}

/** Whether a fraction has a place in the disc: p must not divide the bottom */
export const isInteger = (x: Fraction, p: Prime) => mod(x.under, BigInt(p)) !== ZERO;

/** How many times p divides x. Infinity for 0. */
export function valuation(x: Fraction, p: Prime): number {
  if (x.top === ZERO) return Infinity;
  const q = BigInt(p);
  let [v, a, b] = [0, x.top, x.under];
  while (a % q === ZERO) { a /= q; v++; }
  while (b % q === ZERO) { b /= q; v--; }
  return v;
}

/** The digits of a p-adic integer, last one first, worked out as far as anybody asks */
export function digitsOf(x: Fraction, p: Prime): (k: number) => number {
  const q = BigInt(p);
  const under = Number(mod(x.under, q));
  let inverse = 1;
  while ((inverse * under) % p !== 1) inverse++;
  const known: number[] = [];
  let rest = x.top;
  return (k) => {
    while (known.length <= k) {
      // The digit d for which x − d is p times something, and then that something
      const d = (Number(mod(rest, q)) * inverse) % p;
      known.push(d);
      rest = (rest - BigInt(d) * x.under) / q;
    }
    return known[k];
  };
}

/** The smallest whole number from 0 up that ends in these digits */
export const smallest = (digits: number[], p: Prime) => digits.reduceRight((n, d) => n * BigInt(p) + BigInt(d), ZERO);

export type Digits = (k: number) => number;

/** Steps made by each wheel on the way to x when s is added: the shorter way round, which only matters beyond half a turn */
export function stepsOf(x: Digits, s: Digits, p: Prime): Digits {
  const known: number[] = [];
  let carry = 0;
  return (k) => {
    while (known.length <= k) {
      const i = known.length;
      const go = s(i) + carry;
      known.push(go > p / 2 ? go - p : go);
      carry = x(i) + go >= p ? 1 : 0;
    }
    return known[k];
  };
}

/** How far each wheel stands from the top of its own frame, in steps, part of the way through an addition */
export const midway = (x: Digits, steps: Digits, done: (k: number) => number): Digits => (k) => x(k) + steps(k) * done(k);

export interface Wheel { x: number; y: number; radius: number; angle: number }

/** The wheel reached by following `depth` digits inwards, which may be between two digits while the wheels turn */
export function wheelAt(digits: Digits, depth: number, p: Prime): Wheel {
  const { ratio, out } = SHAPE[p];
  const wheel = { x: 0, y: 0, radius: 1, angle: TOP };
  for (let k = 0; k < depth; k++) {
    wheel.angle += digits(k) * stepOf(p);
    wheel.x += wheel.radius * out * Math.cos(wheel.angle);
    wheel.y += wheel.radius * out * Math.sin(wheel.angle);
    wheel.radius *= ratio;
  }
  return wheel;
}

/** Wheels this far further in are too small to matter to a double */
const BEYOND = 44;

/**
 * From the middle of the wheel at `depth` to the number itself, in radii of that wheel, as seen on the page.
 * It is summed from the inside out, so it stays exact however deep the wheel is.
 */
export function inwards(digits: Digits, depth: number, p: Prime): [number, number] {
  const { ratio, out } = SHAPE[p];
  const angles: number[] = [];
  let turned = 0;
  for (let k = 0; k < depth + BEYOND; k++) { turned += digits(k); angles.push(TOP + (turned % p) * stepOf(p)); }
  let [x, y] = [0, 0];
  for (let k = depth + BEYOND - 1; k >= depth; k--) [x, y] = [out * Math.cos(angles[k]) + ratio * x, out * Math.sin(angles[k]) + ratio * y];
  return [x, y];
}

/** The digits that lead to a place on the disc, stopping at the last medallion that holds it. Null outside the disc. */
export function digitsAt(x: number, y: number, p: Prime, depth: number): number[] | null {
  if (Math.hypot(x, y) > 1) return null;
  const { ratio, out } = SHAPE[p];
  const found: number[] = [];
  let angle = TOP;
  while (found.length < depth) {
    const d = (((Math.round((Math.atan2(y, x) - angle) / stepOf(p)) % p) + p) % p);
    angle += d * stepOf(p);
    x = (x - out * Math.cos(angle)) / ratio;
    y = (y - out * Math.sin(angle)) / ratio;
    if (Math.hypot(x, y) > 1) break;
    found.push(d);
  }
  return found;
}
