import type { Fn } from './formula';

/** Looking at a function ever closer to one input, from each side. */
export interface Approach {
  distance: number;
  left: number;
  right: number;
}

export const approach = (f: Fn, a: number, steps = 6): Approach[] =>
  Array.from({ length: steps }, (_, i) => {
    const distance = 10 ** -(i + 1);
    return { distance, left: f(a - distance), right: f(a + distance) };
  });

export type SideVerdict = { kind: 'settles'; at: number } | { kind: 'grows'; sign: 1 | -1 } | { kind: 'empty' } | { kind: 'unsettled' };

/** What six steps of tenfold closer suggest. Evidence from a table, not a proof. */
export function verdict(values: readonly number[]): SideVerdict {
  const [before, last] = values.slice(-2);
  const early = values[2];
  if (!Number.isFinite(last) || !Number.isFinite(before)) return { kind: 'empty' };
  if (Math.abs(last - before) <= 5e-3 * Math.max(1, Math.abs(last))) return { kind: 'settles', at: last };
  if (Math.abs(last) > 1.5 * Math.abs(before) && Math.abs(before) > Math.abs(early) && Math.sign(last) === Math.sign(before)) return { kind: 'grows', sign: last > 0 ? 1 : -1 };
  return { kind: 'unsettled' };
}
