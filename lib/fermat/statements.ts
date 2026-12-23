/**
 * A checker confirms that a proof proves its statement. Whether the statement is the one you meant is a
 * separate question. These near-copies of Fermat's Last Theorem differ in one word, and a small search
 * shows which of them are false.
 */
import { ZERO } from '@/lib/abc/bigint';

export type NumberKind = 'positive' | 'withZero' | 'nonzeroIntegers' | 'allIntegers';

export const NUMBER_KINDS: readonly { value: NumberKind; label: string }[] = [
  { value: 'positive', label: 'positive whole numbers' },
  { value: 'withZero', label: 'whole numbers from 0' },
  { value: 'nonzeroIntegers', label: 'non-zero integers' },
  { value: 'allIntegers', label: 'all integers' },
];

function candidates(kind: NumberKind, R: number): number[] {
  const out: number[] = [];
  const lo = kind === 'positive' ? 1 : kind === 'withZero' ? 0 : -R;
  for (let v = lo; v <= R; v++) if (v !== 0 || kind === 'withZero' || kind === 'allIntegers') out.push(v);
  return out.sort((a, b) => Math.abs(a) - Math.abs(b) || b - a);
}

export interface StatementReport {
  tried: number;
  counterexample: { x: number; y: number; z: number; n: number } | null;
}

/** Search −R … R (or the allowed part of it) for xⁿ + yⁿ = zⁿ with minN ≤ n ≤ maxN, smallest first. */
export function testStatement(kind: NumberKind, minN: number, maxN = 7, R = 14): StatementReport {
  const values = candidates(kind, R);
  let tried = 0;
  for (let n = minN; n <= maxN; n++) {
    const e = BigInt(n);
    const powers = new Map(values.map((v) => [v, BigInt(v) ** e]));
    for (const z of values)
      for (const y of values)
        for (const x of values) {
          tried++;
          if (powers.get(x)! + powers.get(y)! - powers.get(z)! === ZERO) return { tried, counterexample: { x, y, z, n } };
        }
  }
  return { tried, counterexample: null };
}

/** Whether this version is a theorem: exactly when zero is excluded and exponents start at 3 or more. */
export const isFermat = (kind: NumberKind, minN: number): boolean => minN >= 3 && (kind === 'positive' || kind === 'nonzeroIntegers');
