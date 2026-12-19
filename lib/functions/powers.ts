import type { Fn } from './formula';

/** Powers with whole, fractional and negative exponents, on the real line. */

export function gcd(a: number, b: number): number {
  [a, b] = [Math.abs(a), Math.abs(b)];
  while (b) [a, b] = [b, a % b];
  return a;
}

export interface PowerFacts {
  /** p/q in lowest terms, q > 0. */
  p: number;
  q: number;
  /** Symmetry: even graphs mirror in the y-axis, odd graphs turn half-way round the origin. */
  symmetry: 'even' | 'odd' | 'none';
  negativeInputs: boolean;
  atZero: boolean;
}

/** x^(p/q) as a real function: odd roots of negative numbers are allowed, even roots are not. */
export function fractionPower(p: number, q: number): { f: Fn; facts: PowerFacts } {
  const g = gcd(p, q) || 1;
  const s = q < 0 ? -1 : 1;
  const [P, Q] = [(s * p) / g + 0, (s * q) / g];
  const negativeInputs = Q % 2 === 1;
  const evenTop = P % 2 === 0;
  return {
    f: (x) => {
      if (x === 0) return P > 0 ? 0 : P === 0 ? 1 : NaN;
      if (x < 0 && !negativeInputs) return NaN;
      const size = Math.abs(x) ** (P / Q);
      return Number.isFinite(size) ? (x < 0 && !evenTop ? -size : size) : NaN;
    },
    facts: { p: P, q: Q, symmetry: negativeInputs ? (evenTop ? 'even' : 'odd') : 'none', negativeInputs, atZero: P >= 0 },
  };
}

/**
 * Fill in the rungs between base⁰ = 1 and base¹ with q equal multiplications: rung p is base^(p/q).
 */
export const ladder = (base: number, q: number): number[] => Array.from({ length: q + 1 }, (_, p) => base ** (p / q));

/** Scale a body up by a factor in every direction. */
export const scaledUp = (factor: number) => ({
  length: factor,
  area: factor ** 2,
  volume: factor ** 3,
  /** Weight over bone cross-section: the load each square centimetre carries. */
  load: factor,
});
