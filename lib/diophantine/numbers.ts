/**
 * The numbers the demos approximate, each computable to any number of digits.
 *
 * Algebraic numbers carry their minimal polynomial (constant term first), which the Liouville,
 * Thue and Roth lessons need: its degree d sets Liouville’s exponent, and its coefficients set the
 * constant in Liouville’s inequality.
 */
import {
  computeE,
  computeLog2,
  computeLog3,
  computePhi,
  computePi,
  computePolyRoot,
  computeRoot,
  computeZeta3,
  type Interval,
} from './real';
import { cfOfInterval } from './cf';

export type NumberId =
  | 'phi'
  | 'sqrt2'
  | 'sqrt3'
  | 'cbrt2'
  | 'cbrt3'
  | 'root4of2'
  | 'plastic'
  | 'pi'
  | 'e'
  | 'log2'
  | 'log3'
  | 'zeta3';

export interface NumberInfo {
  id: NumberId;
  /** How it is written on screen. */
  label: string;
  /** How it is described in prose. */
  name: string;
  /** Degree over ℚ, or null for a number known (or believed) to be transcendental. */
  degree: number | null;
  /** Minimal polynomial, constant term first, for algebraic numbers. */
  poly?: readonly number[];
  compute: (digits: number) => Interval;
}

export const NUMBERS: Record<NumberId, NumberInfo> = {
  phi: { id: 'phi', label: 'φ', name: 'the golden ratio', degree: 2, poly: [-1, -1, 1], compute: computePhi },
  sqrt2: { id: 'sqrt2', label: '√2', name: 'the square root of 2', degree: 2, poly: [-2, 0, 1], compute: (d) => computeRoot(2, 2, d) },
  sqrt3: { id: 'sqrt3', label: '√3', name: 'the square root of 3', degree: 2, poly: [-3, 0, 1], compute: (d) => computeRoot(3, 2, d) },
  cbrt2: { id: 'cbrt2', label: '∛2', name: 'the cube root of 2', degree: 3, poly: [-2, 0, 0, 1], compute: (d) => computeRoot(2, 3, d) },
  cbrt3: { id: 'cbrt3', label: '∛3', name: 'the cube root of 3', degree: 3, poly: [-3, 0, 0, 1], compute: (d) => computeRoot(3, 3, d) },
  root4of2: { id: 'root4of2', label: '⁴√2', name: 'the fourth root of 2', degree: 4, poly: [-2, 0, 0, 0, 1], compute: (d) => computeRoot(2, 4, d) },
  plastic: {
    id: 'plastic',
    label: 'ρ',
    name: 'the plastic number, the real root of x³ = x + 1',
    degree: 3,
    poly: [-1, -1, 0, 1],
    compute: (d) => computePolyRoot([-1, -1, 0, 1], 1.3, 1.4, d),
  },
  pi: { id: 'pi', label: 'π', name: 'π', degree: null, compute: computePi },
  e: { id: 'e', label: 'e', name: 'e', degree: null, compute: computeE },
  log2: { id: 'log2', label: 'log 2', name: 'the natural logarithm of 2', degree: null, compute: computeLog2 },
  log3: { id: 'log3', label: 'log 3', name: 'the natural logarithm of 3', degree: null, compute: computeLog3 },
  zeta3: { id: 'zeta3', label: 'ζ(3)', name: 'Apéry’s constant ζ(3)', degree: null, compute: computeZeta3 },
};

const cache = new Map<string, Interval>();

/** The number to `digits` decimals, cached. */
export function numberValue(id: NumberId, digits: number): Interval {
  const key = `${id}:${digits}`;
  let v = cache.get(key);
  if (!v) {
    v = NUMBERS[id].compute(digits);
    cache.set(key, v);
  }
  return v;
}

const cfCache = new Map<string, bigint[]>();

/** The certain partial quotients of the number computed to `digits` decimals, cached. */
export function numberCF(id: NumberId, digits: number): bigint[] {
  const key = `${id}:${digits}`;
  let v = cfCache.get(key);
  if (!v) {
    v = cfOfInterval(numberValue(id, digits));
    cfCache.set(key, v);
  }
  return v;
}
