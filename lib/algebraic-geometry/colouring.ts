/** Colouring a graph with three colours, asked as polynomial equations. */
import { groebner, isOne, standardMonomials } from './groebner';
import { add, constant, mul, pow, sub, variable, type Poly } from './poly';

export type Edge = readonly [number, number];
/** The colours are the three complex cube roots of 1. Neighbours i and j differ exactly when xᵢ² + xᵢxⱼ + xⱼ² = 0. */
export function colourEquations(n: number, edges: readonly Edge[]): Poly[] {
  const x = Array.from({ length: n }, (_, i) => variable(n, i));
  return [...x.map((v) => sub(pow(v, 3), constant(n, 1))), ...edges.map(([i, j]) => add(add(pow(x[i], 2), mul(x[i], x[j])), pow(x[j], 2)))];
}
export interface ColourResult {
  /** From the algebra alone: how many ways there are, counted with the three colours told apart. */
  ways: number | null;
  possible: boolean | null;
  pairs: number;
  /** One colouring, found by search, to paint the map with. Four colours are used if three will not do. */
  paint: number[];
}
export function colour(n: number, edges: readonly Edge[]): ColourResult {
  const { basis, complete, pairs } = groebner(colourEquations(n, edges), 'grevlex', { pairs: 1200, terms: 500 });
  const near = (i: number, c: number[]) => edges.flatMap(([a, b]) => (a === i ? [c[b]] : b === i ? [c[a]] : []));
  const paint = (k: number): number[] | null => {
    const c: number[] = new Array(n).fill(-1);
    const go = (i: number): boolean => {
      if (i === n) return true;
      for (let v = 0; v < k; v++) if (!near(i, c).includes(v)) {
        c[i] = v;
        if (go(i + 1)) return true;
        c[i] = -1;
      }
      return false;
    };
    return go(0) ? c : null;
  };
  return {
    ways: complete ? (isOne(basis) ? 0 : (standardMonomials(basis, 'grevlex', 3000)?.length ?? null)) : null,
    possible: complete ? !isOne(basis) : null,
    pairs,
    paint: paint(3) ?? paint(4) ?? new Array(n).fill(0),
  };
}
