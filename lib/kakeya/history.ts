/**
 * Dated lower bounds for the dimension of Kakeya (Besicovitch) sets, from the literature.
 *
 * Sources: J. Zahl, "A Survey of the Kakeya conjecture, 2000–2025", arXiv:2512.09397 (10 December
 * 2025, CC BY 4.0), and the papers cited there; retrieved 10 December 2026. Exponents that are
 * formulas in n (Drury, Wolff, Bourgain, Katz–Tao) are stored as functions, and the tests recompute
 * the ℝ³ values from them. "Small constant" improvements (Katz–Łaba–Tao, Katz–Zahl) have constants
 * too small to draw; they are stored as 2.5 with `plusEpsilon` set.
 */

type BoundKind = 'Hausdorff' | 'Minkowski' | 'both';

export interface DimensionBound {
  year: number;
  who: string;
  /** Short citation. */
  source: string;
  /** The bound in ℝ³. */
  value: number;
  /** True when the result is "value + c" for a tiny absolute constant c > 0. */
  plusEpsilon?: boolean;
  kind: BoundKind;
  /** The bound in ℝⁿ, where the paper gives one as a formula. */
  formula?: (n: number) => number;
  formulaText?: string;
  note: string;
}

export const R3_BOUNDS: readonly DimensionBound[] = [
  {
    year: 1971,
    who: 'Davies (the plane)',
    source: 'R. O. Davies, Proc. Cambridge Philos. Soc. 69 (1971)',
    value: 2,
    kind: 'Hausdorff',
    note: 'In ℝ² every Besicovitch set has dimension 2. In ℝ³ the same slicing gives only 2.',
  },
  {
    year: 1983,
    who: 'Drury',
    source: 'S. Drury, Illinois J. Math. 27 (1983)',
    value: 2,
    kind: 'Hausdorff',
    formula: (n) => (n + 1) / 2,
    formulaText: '(n + 1)/2',
    note: 'The bush argument: tubes through one point.',
  },
  {
    year: 1991,
    who: 'Bourgain',
    source: 'J. Bourgain, Geom. Funct. Anal. 1 (1991)',
    value: 7 / 3,
    kind: 'Hausdorff',
    note: 'Geometric combinatorics of tubes, and the link to Fourier restriction.',
  },
  {
    year: 1995,
    who: 'Wolff',
    source: 'T. Wolff, Rev. Mat. Iberoam. 11 (1995)',
    value: 5 / 2,
    kind: 'Hausdorff',
    formula: (n) => (n + 2) / 2,
    formulaText: '(n + 2)/2',
    note: 'The hairbrush: tubes crossing one stem tube.',
  },
  {
    year: 1999,
    who: 'Bourgain',
    source: 'J. Bourgain, Geom. Funct. Anal. 9 (1999)',
    value: (13 * 3 + 12) / 25,
    kind: 'Minkowski',
    formula: (n) => (13 * n + 12) / 25,
    formulaText: '13n/25 + 12/25',
    note: 'Sums and differences of slices. Beats Wolff only in high dimensions.',
  },
  {
    year: 1999,
    who: 'Katz and Tao (Hausdorff)',
    source: 'N. H. Katz and T. Tao, Math. Res. Lett. 6 (1999)',
    value: (6 * 3 + 5) / 11,
    kind: 'Hausdorff',
    formula: (n) => (6 * n + 5) / 11,
    formulaText: '6n/11 + 5/11',
    note: 'The Hausdorff companion of their Minkowski bound. It never beats Wolff below n = 12, where the two tie.',
  },
  {
    year: 1999,
    who: 'Katz and Tao',
    source: 'N. H. Katz and T. Tao, Math. Res. Lett. 6 (1999)',
    value: (4 * 3 + 3) / 7,
    kind: 'Minkowski',
    formula: (n) => (4 * n + 3) / 7,
    formulaText: '(4n + 3)/7',
    note: 'Arithmetic projections. Beats Wolff for n ≥ 9.',
  },
  {
    year: 2000,
    who: 'Katz, Łaba and Tao',
    source: 'N. H. Katz, I. Łaba and T. Tao, Annals of Math. 152 (2000)',
    value: 5 / 2,
    plusEpsilon: true,
    kind: 'Minkowski',
    note: 'Upper Minkowski dimension 5/2 + c for a tiny absolute constant c: stickiness, planiness and graininess.',
  },
  {
    year: 2019,
    who: 'Katz and Zahl',
    source: 'N. H. Katz and J. Zahl, J. Amer. Math. Soc. 32 (2019)',
    value: 5 / 2,
    plusEpsilon: true,
    kind: 'Hausdorff',
    note: 'Hausdorff dimension 5/2 + c, overcoming the SL₂ example.',
  },
  {
    year: 2022,
    who: 'Wang and Zahl (sticky sets)',
    source: 'H. Wang and J. Zahl, arXiv:2210.09581 (2022); J. Amer. Math. Soc. 39 (2026)',
    value: 3,
    kind: 'both',
    note: 'Dimension 3 for sticky Kakeya sets only.',
  },
  {
    year: 2025,
    who: 'Wang and Zahl',
    source: 'H. Wang and J. Zahl, arXiv:2502.17655 (24 February 2025)',
    value: 3,
    kind: 'both',
    note: 'Every Kakeya set in ℝ³ has Hausdorff and Minkowski dimension 3.',
  },
];

/** The best Hausdorff-dimension bound in ℝ³ known in a given year (sticky-only results excluded). */
export function bestR3HausdorffBound(year: number): { value: number; plusEpsilon: boolean } {
  let best = { value: 0, plusEpsilon: false };
  for (const b of R3_BOUNDS) {
    if (b.year > year || b.kind === 'Minkowski' || b.who.includes('sticky') || b.who.includes('plane')) continue;
    const better = b.value > best.value || (b.value === best.value && b.plusEpsilon && !best.plusEpsilon);
    if (better) best = { value: b.value, plusEpsilon: !!b.plusEpsilon };
  }
  return best;
}
