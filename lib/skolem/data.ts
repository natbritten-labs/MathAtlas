/**
 * Famous recurrences and published data for the Skolem Problem module.
 *
 * OEIS sequences: OEIS Foundation Inc., The On-Line Encyclopedia of Integer Sequences,
 * https://oeis.org, entries retrieved 9 December 2026. Licence: CC BY-SA 4.0 (credited on every page
 * that shows them). The first terms are bundled; __tests__/skolem recomputes every one from its
 * recurrence.
 *
 * Literature examples are cited where they are defined, and every zero set listed here is recomputed
 * in the tests (by exact search, and where possible proved complete by the p-adic certificate in
 * lib/skolem/padic.ts).
 */

export interface OeisSequence {
  id: string;
  name: string;
  coeffs: readonly number[];
  init: readonly number[];
  /** The first terms as published, offset 0. */
  terms: readonly string[];
}

/** First 30 terms of six recurrences, from the OEIS (retrieved 9 December 2026, CC BY-SA 4.0). */
export const OEIS_SEQUENCES: readonly OeisSequence[] = [
  {
    id: 'A000045',
    name: 'Fibonacci numbers',
    coeffs: [1, 1],
    init: [0, 1],
    terms: '0,1,1,2,3,5,8,13,21,34,55,89,144,233,377,610,987,1597,2584,4181,6765,10946,17711,28657,46368,75025,121393,196418,317811,514229'.split(','),
  },
  {
    id: 'A000129',
    name: 'Pell numbers',
    coeffs: [2, 1],
    init: [0, 1],
    terms: '0,1,2,5,12,29,70,169,408,985,2378,5741,13860,33461,80782,195025,470832,1136689,2744210,6625109,15994428,38613965,93222358,225058681,543339720,1311738121,3166815962,7645370045,18457556052,44560482149'.split(','),
  },
  {
    id: 'A000073',
    name: 'Tribonacci numbers',
    coeffs: [1, 1, 1],
    init: [0, 0, 1],
    terms: '0,0,1,1,2,4,7,13,24,44,81,149,274,504,927,1705,3136,5768,10609,19513,35890,66012,121415,223317,410744,755476,1389537,2555757,4700770,8646064'.split(','),
  },
  {
    id: 'A000931',
    name: 'Padovan sequence',
    coeffs: [0, 1, 1],
    init: [1, 0, 0],
    terms: '1,0,0,1,0,1,1,1,2,2,3,4,5,7,9,12,16,21,28,37,49,65,86,114,151,200,265,351,465,616'.split(','),
  },
  {
    id: 'A001608',
    name: 'Perrin sequence',
    coeffs: [0, 1, 1],
    init: [3, 0, 2],
    terms: '3,0,2,3,2,5,5,7,10,12,17,22,29,39,51,68,90,119,158,209,277,367,486,644,853,1130,1497,1983,2627,3480'.split(','),
  },
  {
    id: 'A007420',
    name: 'Berstel sequence',
    coeffs: [2, -4, 4],
    init: [0, 0, 1],
    terms: '0,0,1,2,0,-4,0,16,16,-32,-64,64,256,0,-768,-512,2048,3072,-4096,-12288,4096,40960,16384,-114688,-131072,262144,589824,-393216,-2097152,-262144'.split(','),
  },
];

export interface Example {
  id: string;
  label: string;
  coeffs: readonly number[];
  init: readonly number[];
  /** What the example shows. */
  note: string;
  /** Where it comes from. */
  source: string;
  /** Every zero, where that is known; recomputed (and where possible certified) in the tests. */
  zeros?: readonly number[];
}

/** The recurrences the demos offer as presets. */
export const EXAMPLES: readonly Example[] = [
  {
    id: 'fibonacci',
    label: 'Fibonacci',
    coeffs: [1, 1],
    init: [0, 1],
    note: 'One real root, φ ≈ 1.618, dominates. Only u(0) is zero.',
    source: 'OEIS A000045',
    zeros: [0],
  },
  {
    id: 'berstel',
    label: 'Berstel',
    coeffs: [2, -4, 4],
    init: [0, 0, 1],
    note: 'Order 3 with exactly six zeros, the most any non-degenerate order-3 sequence can have (Beukers, 1991).',
    source: 'Berstel’s sequence, OEIS A007420; F. Beukers, Compositio Math. 77 (1991) 165–177',
    zeros: [0, 1, 4, 6, 13, 52],
  },
  {
    id: 'bavencoffe-4',
    label: 'Order 4, nine zeros',
    coeffs: [2, -4, 8, -8],
    init: [1, 0, 0, 0],
    note: 'From a family of Bavencoffe and Bézivin built to have many zeros: nine at order 4.',
    source: 'E. Bavencoffe and J.-P. Bézivin, Monatsh. Math. 120 (1995) 189–204, as presented in M. Waldschmidt’s lecture slides',
    zeros: [1, 2, 3, 6, 7, 9, 11, 18, 27],
  },
  {
    id: 'bavencoffe-5',
    label: 'Order 5, fourteen zeros',
    coeffs: [2, -4, 8, -16, 16],
    init: [1, 0, 0, 0, 0],
    note: 'The order-5 member of the same family, with fourteen zeros.',
    source: 'E. Bavencoffe and J.-P. Bézivin, Monatsh. Math. 120 (1995) 189–204, as presented in M. Waldschmidt’s lecture slides',
    zeros: [1, 2, 3, 4, 7, 8, 9, 11, 13, 14, 19, 22, 33, 44],
  },
  {
    id: 'alternating',
    label: '2ⁿ + (−2)ⁿ',
    coeffs: [0, 4],
    init: [2, 0],
    note: 'Degenerate: the roots 2 and −2 have ratio −1, a root of unity, and every odd n is a zero.',
    source: 'Constructed for this module',
  },
  {
    id: 'ratio-i',
    label: 'Ratio i',
    coeffs: [6, -18, 30, -25],
    init: [0, 1, 2, 3],
    note: 'Degenerate, since (1 + 2i)/(2 − i) = i, yet with only one zero: each subsequence u(4n + r) is non-degenerate and none vanishes identically.',
    source: 'Constructed for this module: characteristic polynomial (x² − 2x + 5)(x² − 4x + 5)',
    zeros: [0],
  },
  {
    id: 'interleaved',
    label: 'Fibonacci − 1, interleaved',
    coeffs: [0, 2, 0, 0, 0, -1],
    init: [0, -1, 0, 0, 0, 0],
    note: 'Zero at every even n, and at n = 3 and 5: an arithmetic progression plus finitely many extra zeros.',
    source: 'Constructed for this module: u(2m) = 0 and u(2m + 1) = F(m) − 1',
  },
  {
    id: 'tribonacci',
    label: 'Tribonacci',
    coeffs: [1, 1, 1],
    init: [0, 0, 1],
    note: 'A dominant real root ≈ 1.839 and a smaller complex pair.',
    source: 'OEIS A000073',
    zeros: [0, 1],
  },
  {
    id: 'lucas',
    label: 'Lucas',
    coeffs: [1, 1],
    init: [2, 1],
    note: 'The Lucas numbers 2, 1, 3, 4, 7, 11, … are never divisible by 5, so none of them is zero.',
    source: 'Lucas numbers, OEIS A000032',
    zeros: [],
  },
  {
    id: 'order-five-wall',
    label: 'Two pairs on one circle',
    coeffs: [6, -21, 41, -50, 25],
    init: [0, 1, 3, -2, 1],
    note: 'Four roots of modulus √5 (two conjugate pairs) and one smaller root, 1: the shape no published method decides at order 5.',
    source: 'Constructed for this module: characteristic polynomial (x² − 2x + 5)(x² − 3x + 5)(x − 1)',
  },
];

export const exampleById = (id: string): Example => {
  const e = EXAMPLES.find((x) => x.id === id);
  if (!e) throw new Error(`Unknown example ${id}`);
  return e;
};

export interface ZeroRecord {
  order: number;
  /** Zeros of the best example cited here for a non-degenerate integer sequence of this order. */
  count: number;
  /** Whether the count is proved to be the maximum. */
  maximal: boolean;
  exampleId?: string;
  source: string;
}

/** How many zeros a non-degenerate integer recurrence of small order can have. */
export const ZERO_RECORDS: readonly ZeroRecord[] = [
  { order: 2, count: 1, maximal: true, source: 'Elementary: c₁λ₁ⁿ = −c₂λ₂ⁿ fixes (λ₁/λ₂)ⁿ, which takes each value at most once' },
  { order: 3, count: 6, maximal: true, exampleId: 'berstel', source: 'Beukers, Compositio Math. 77 (1991); Berstel’s sequence attains it' },
  { order: 4, count: 9, maximal: false, exampleId: 'bavencoffe-4', source: 'Bavencoffe and Bézivin (1995); not known to be the maximum' },
  { order: 5, count: 14, maximal: false, exampleId: 'bavencoffe-5', source: 'Bavencoffe and Bézivin (1995); not known to be the maximum' },
];
