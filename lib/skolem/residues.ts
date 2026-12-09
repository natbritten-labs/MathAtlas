/**
 * A recurrence modulo m is eventually periodic: its state (k consecutive residues) can take at most
 * mᵏ values. If 0 never appears among the residues, no term is zero. That is the simplest proof that
 * a sequence has no zeros, and Skolem conjectured in 1937 that for simple sequences with no zeros
 * on ℤ some modulus coprime to a_k always works (the exponential local–global principle).
 */
import { mod } from './bigint';
import { type Recurrence, order, terms, zerosOf } from './recurrence';

export interface ResidueCycle {
  m: number;
  /** Residues u(0), …, u(preperiod + period − 1) mod m; after that they repeat with the period. */
  residues: number[];
  preperiod: number;
  period: number;
  /** Indices n < preperiod + period with u(n) ≡ 0 (mod m). */
  zeroIndices: number[];
}

/** The eventually periodic residues of u mod m, or null if the cycle is longer than `cap`. */
export function residueCycle(rec: Recurrence, m: number, cap = 250_000): ResidueCycle | null {
  if (m < 2) return null;
  const k = order(rec);
  const M = BigInt(m);
  const a = rec.coeffs.map((c) => Number(mod(c, M)));
  const state = rec.init.map((c) => Number(mod(c, M)));
  const seen = new Map<string, number>();
  const residues: number[] = [];
  for (let n = 0; n <= cap; n++) {
    const key = state.join(',');
    const prev = seen.get(key);
    if (prev !== undefined) {
      const out = residues.slice(0, n);
      return { m, residues: out, preperiod: prev, period: n - prev, zeroIndices: out.flatMap((r, i) => (r === 0 ? [i] : [])) };
    }
    seen.set(key, n);
    residues.push(state[0]);
    let next = 0;
    for (let i = 0; i < k; i++) next = (next + a[i] * state[k - 1 - i]) % m;
    for (let i = 0; i < k - 1; i++) state[i] = state[i + 1];
    state[k - 1] = next;
  }
  return null;
}

/** The smallest modulus m ≤ limit for which u(n) mod m is never 0, if there is one. */
export function obstructingModulus(rec: Recurrence, limit = 200): ResidueCycle | null {
  // A zero among the first terms is seen by every modulus, so no search is needed (and it would be slow).
  if (zerosOf(terms(rec, 300, 2000).values).length) return null;
  for (let m = 2; m <= limit; m++) {
    const c = residueCycle(rec, m, 20_000);
    if (c && c.zeroIndices.length === 0) return c;
  }
  return null;
}
