/**
 * Curves whose point counts agree modulo powers of 3. The collection was found by computation: every
 * small Weierstrass equation with conductor at most 400 was tested against the curve of conductor 33.
 * The conductors are recomputed in the tests, and the traces are counted here.
 */
import { countPointsModP } from '@/lib/abc/frey';
import { primesUpTo } from '@/lib/langlands/arith';
import { toWeierstrass, type Coefficients } from './forms';

export interface LiftCurve {
  conductor: number;
  a: Coefficients;
  equation: string;
}

export const LIFT_CURVES: readonly LiftCurve[] = [
  { conductor: 33, a: [1, 1, 0, -11, 0], equation: 'y² + xy = x³ + x² − 11x' },
  { conductor: 297, a: [1, -1, 0, 12, -19], equation: 'y² + xy = x³ − x² + 12x − 19' },
  { conductor: 11, a: [0, -1, 1, 0, 0], equation: 'y² + y = x³ − x²' },
  { conductor: 77, a: [1, 1, 0, 4, 11], equation: 'y² + xy = x³ + x² + 4x + 11' },
  { conductor: 99, a: [1, -1, 0, -15, 8], equation: 'y² + xy = x³ − x² − 15x + 8' },
  { conductor: 121, a: [1, 1, 0, -2, -7], equation: 'y² + xy = x³ + x² − 2x − 7' },
  { conductor: 14, a: [1, 0, 1, -1, 0], equation: 'y² + xy + y = x³ − x' },
  { conductor: 15, a: [1, 1, 1, 0, 0], equation: 'y² + xy + y = x³ + x²' },
  { conductor: 17, a: [1, -1, 1, -1, 0], equation: 'y² + xy + y = x³ − x² − x' },
  { conductor: 21, a: [1, 0, 0, 1, 0], equation: 'y² + xy = x³ + x' },
  { conductor: 37, a: [0, 0, 1, -1, 0], equation: 'y² + y = x³ − x' },
  { conductor: 43, a: [0, 1, 1, 0, 0], equation: 'y² + y = x³ + x²' },
];

/** Primes compared: below 200, leaving out 3 itself. */
export const LIFT_PRIMES: readonly number[] = primesUpTo(199).filter((p) => p !== 3);

const cache = new Map<number, (number | null)[]>();

/** aₚ at each compared prime, or null where p divides the conductor. */
export function liftTraces(curve: LiftCurve): (number | null)[] {
  let t = cache.get(curve.conductor);
  if (!t) {
    const A = toWeierstrass(curve.a);
    t = LIFT_PRIMES.map((p) => (curve.conductor % p === 0 ? null : p + 1 - countPointsModP(A, p)));
    cache.set(curve.conductor, t);
  }
  return t;
}

export interface Agreement {
  curve: LiftCurve;
  /** Per compared prime: true, false, or null where either curve has bad reduction. */
  marks: (boolean | null)[];
  failsAt: number | null;
}

/** Which curves have the same aₚ as the target modulo 3ⁿ, at every prime compared. */
export function agreements(target: LiftCurve, n: number): Agreement[] {
  const m = 3 ** n;
  const mine = liftTraces(target);
  return LIFT_CURVES.map((curve) => {
    const marks = liftTraces(curve).map((t, i) => (t === null || mine[i] === null ? null : (t - mine[i]!) % m === 0));
    const bad = marks.indexOf(false);
    return { curve, marks, failsAt: bad < 0 ? null : LIFT_PRIMES[bad] };
  });
}
