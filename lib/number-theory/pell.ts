/** Continued fractions of square roots, Pell's equation, and Archimedes' cattle, all in whole numbers. */
import { isSquareB, isqrtB } from './big';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

/** √d = [first; block, block, …], or an empty block when d is a square. Null if the block passes `most` terms. */
export function rootFraction(d: bigint, most = 200_000): { first: bigint; block: bigint[] } | null {
  const first = isqrtB(d);
  if (first * first === d) return { first, block: [] };
  const block: bigint[] = [];
  let [m, k, a] = [ZERO, ONE, first];
  do {
    m = k * a - m;
    k = (d - m * m) / k;
    a = (first + m) / k;
    block.push(a);
    if (block.length > most) return null;
  } while (a !== TWO * first);
  return { first, block };
}

/** The numerator and denominator of [terms]. */
function convergent(terms: readonly bigint[]): [bigint, bigint] {
  let [p0, p1, q0, q1] = [ONE, terms[0], ZERO, ONE];
  for (const a of terms.slice(1)) [p0, p1, q0, q1] = [p1, a * p1 + p0, q1, a * q1 + q0];
  return [p1, q1];
}

export type Solution = readonly [x: bigint, y: bigint];

/** The least x, y > 0 with x² − d·y² = 1; null when d is a square or the block is too long. */
export function pell(d: bigint, most?: number): Solution | null {
  const f = rootFraction(d, most);
  if (!f?.block.length) return null;
  const once = convergent([f.first, ...f.block.slice(0, -1)]);
  return f.block.length % 2 ? times(d, once, once) : once;
}

/** (x + y√d)(u + v√d). */
const times = (d: bigint, [x, y]: Solution, [u, v]: Solution): Solution => [x * u + d * y * v, x * v + y * u];

export function power(d: bigint, base: Solution, e: number): Solution {
  let out: Solution = [ONE, ZERO];
  for (let b = base; e; e >>= 1, b = times(d, b, b)) if (e & 1) out = times(d, out, b);
  return out;
}

/** Chakravala, the cyclic method of Jayadeva and Bhaskara II: triples a² − d·b² = k, driven to k = 1. */
export function chakravala(d: bigint): { a: bigint; b: bigint; k: bigint }[] | null {
  const root = isqrtB(d);
  if (root * root === d) return null;
  let a = d - root * root <= (root + ONE) ** TWO - d ? root : root + ONE;
  let b = ONE;
  let k = a * a - d;
  const steps = [{ a, b, k }];
  while (k !== ONE && steps.length < 5000) {
    const size = k < 0 ? -k : k;
    // m with a + b·m divisible by k and m² as near d as possible.
    let best: bigint | null = null;
    const gap = (m: bigint) => (m * m > d ? m * m - d : d - m * m);
    for (let m = ONE; m <= size; m += ONE) {
      if ((a + b * m) % size !== ZERO) continue;
      const low = m + ((root - m) / size) * size;
      for (const c of [low - size, low, low + size]) if (c > 0 && (best === null || gap(c) < gap(best))) best = c;
      break;
    }
    const m = best!;
    [a, b, k] = [(a * m + d * b) / size, (a + b * m) / size, (m * m - d) / k];
    steps.push({ a, b, k });
  }
  return steps;
}

/* ------------------------------------------------------------- The cattle of the sun */

/** Bulls and cows by colour, as multiples of one number: the least solution of the first seven conditions. */
export const HERD = {
  whiteBulls: 10366482, blackBulls: 7460514, dappledBulls: 7358060, yellowBulls: 4149387,
  whiteCows: 7206360, blackCows: 4893246, dappledCows: 3515820, yellowCows: 5439213,
} as const;
export type Beast = keyof typeof HERD;
export const HERD_TOTAL = Object.values(HERD).reduce((s, n) => s + n, 0);

/**
 * White and black bulls together must make a square, so the multiple is 4456749·y². Dappled and yellow
 * together must make a triangle, so x² − 410286423278424·y² = 1. That number is 4729494·9314², which
 * leads to the smaller equation u² − 4729494·v² = 1 with v a multiple of 9314.
 */
export const CATTLE = { squareFree: 4456749, d: BigInt(4729494), scale: BigInt(9314) } as const;

/** The power of the least solution whose v is the first multiple of 9314, found modulo 9314. */
export function cattlePower(): number {
  const [u, v] = pell(CATTLE.d)!;
  const m = CATTLE.scale;
  let [a, b, k] = [u % m, v % m, 1];
  while (b) {
    [a, b] = [(a * u + CATTLE.d * b * v) % m, (a * v + b * u) % m];
    k++;
  }
  return k;
}

/** The number each entry of HERD is multiplied by. */
export function cattleMultiple(): bigint {
  const [, v] = power(CATTLE.d, pell(CATTLE.d)!, cattlePower());
  const y = v / CATTLE.scale;
  return BigInt(CATTLE.squareFree) * y * y;
}

export interface HerdReport {
  /** Every digit of each herd, and of all of them together. */
  digits: Record<Beast | 'all', string>;
  /** Which of the nine conditions hold, in the order of the poem. */
  met: boolean[];
}

/** The herds at `multiple` times the least size, written out and checked against the nine conditions. */
export function herdReport(multiple: bigint): HerdReport {
  const of = (b: Beast) => multiple * BigInt(HERD[b]);
  const [W, X, D, Y, w, x, d, y] = [of('whiteBulls'), of('blackBulls'), of('dappledBulls'), of('yellowBulls'), of('whiteCows'), of('blackCows'), of('dappledCows'), of('yellowCows')];
  // left = top / bottom of `whole`, plus some more.
  const part = (left: bigint, top: number, bottom: number, whole: bigint, more = ZERO) => left * BigInt(bottom) === BigInt(top) * whole + more * BigInt(bottom);
  const digits = { all: (multiple * BigInt(HERD_TOTAL)).toString() } as HerdReport['digits'];
  for (const b of Object.keys(HERD) as Beast[]) digits[b] = of(b).toString();
  return {
    digits,
    met: [
      part(W, 5, 6, X, Y), part(X, 9, 20, D, Y), part(D, 13, 42, W, Y),
      part(w, 7, 12, X + x), part(x, 9, 20, D + d), part(d, 11, 30, Y + y), part(y, 13, 42, W + w),
      isSquareB(W + X), isSquareB(BigInt(8) * (D + Y) + ONE),
    ],
  };
}
