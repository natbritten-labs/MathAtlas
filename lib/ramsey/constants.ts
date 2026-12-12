/**
 * Reference data for Ramsey theory.
 *
 * R(s, t) is the smallest n such that every red/blue colouring of the edges of
 * the complete graph on n vertices contains a red clique on s vertices or a
 * blue clique on t vertices. It always exists — that is Ramsey's theorem — and
 * almost none of the values are known.
 */

export interface RamseyValue {
  s: number;
  t: number;
  /** Best known lower bound. Equal to `upper` when the value is settled. */
  lower: number;
  /** Best known upper bound. */
  upper: number;
  known: boolean;
  note?: string;
}

/**
 * Two-colour Ramsey numbers. Only a handful are settled, and the diagonal
 * stops being known after R(4,4).
 */
export const RAMSEY_VALUES: RamseyValue[] = [
  { s: 3, t: 3, lower: 6, upper: 6, known: true, note: 'The party problem' },
  { s: 3, t: 4, lower: 9, upper: 9, known: true },
  { s: 3, t: 5, lower: 14, upper: 14, known: true },
  { s: 3, t: 6, lower: 18, upper: 18, known: true },
  { s: 3, t: 7, lower: 23, upper: 23, known: true },
  { s: 3, t: 8, lower: 28, upper: 28, known: true },
  { s: 3, t: 9, lower: 36, upper: 36, known: true },
  { s: 3, t: 10, lower: 40, upper: 41, known: false },
  {
    s: 4,
    t: 4,
    lower: 18,
    upper: 18,
    known: true,
    note: 'Greenwood and Gleason, 1955; the Paley graph on 17 vertices is the witness',
  },
  { s: 4, t: 5, lower: 25, upper: 25, known: true, note: 'Settled in 1995 after years of computation' },
  { s: 4, t: 6, lower: 36, upper: 40, known: false },
  { s: 4, t: 7, lower: 49, upper: 58, known: false },
  {
    s: 5,
    t: 5,
    lower: 43,
    upper: 46,
    known: false,
    note: 'Lower bound Exoo 1989; upper bound Angeltveit and McKay',
  },
  { s: 5, t: 6, lower: 59, upper: 85, known: false },
  {
    s: 6,
    t: 6,
    lower: 102,
    upper: 165,
    known: false,
    note: 'The lower bound has not moved since 1965',
  },
  { s: 7, t: 7, lower: 205, upper: 492, known: false },
  { s: 8, t: 8, lower: 282, upper: 1518, known: false },
  { s: 9, t: 9, lower: 565, upper: 3987, known: false },
  { s: 10, t: 10, lower: 798, upper: 9075, known: false },
];

interface MulticolourTriangleValue {
  colours: number;
  lower: number;
  upper: number;
  known: boolean;
  note?: string;
}

/**
 * R_k(3): the smallest n such that every k-colouring of the edges of the
 * complete graph on n vertices contains a monochromatic triangle.
 *
 * Exactly one non-trivial value is known, and it has been known since 1955.
 */
export const MULTICOLOUR_TRIANGLE: MulticolourTriangleValue[] = [
  { colours: 1, lower: 3, upper: 3, known: true, note: 'One colour: a triangle is a triangle' },
  { colours: 2, lower: 6, upper: 6, known: true, note: 'The party problem' },
  {
    colours: 3,
    lower: 17,
    upper: 17,
    known: true,
    note: 'Greenwood and Gleason, 1955 — the only non-trivial value ever determined',
  },
  { colours: 4, lower: 51, upper: 62, known: false },
  { colours: 5, lower: 162, upper: 307, known: false },
  { colours: 6, lower: 538, upper: 1838, known: false },
];

/**
 * The classical upper bound R_k(3) <= floor(e * k!) + 1, which comes from a
 * greedy neighbourhood argument. Its shape is k^Θ(k) — and matching that
 * from below is exactly what stayed open until 2026.
 */
export function classicalMulticolourUpperBound(k: number): number {
  let factorial = 1;
  for (let i = 2; i <= k; i++) factorial *= i;
  return Math.floor(Math.E * factorial) + 1;
}

interface RamseyEvent {
  year: number;
  kind: 'foundation' | 'upper' | 'lower' | 'value' | 'machine';
  title: string;
  who: string;
  summary: string;
}

/**
 * The bounds race for the diagonal Ramsey number, plus the landmarks around it.
 */
export const RAMSEY_TIMELINE: RamseyEvent[] = [
  {
    year: 1930,
    kind: 'foundation',
    title: 'Ramsey proves his theorem',
    who: 'Frank Ramsey',
    summary:
      'A paper on formal logic contains, almost incidentally, the result that complete disorder is impossible. Ramsey died that same year, aged 26.',
  },
  {
    year: 1935,
    kind: 'upper',
    title: 'The binomial upper bound',
    who: 'Erdős and Szekeres',
    summary:
      'R(k,k) is at most the central binomial coefficient, which is less than 4^k. This bound stands, in its exponential shape, for 88 years.',
  },
  {
    year: 1947,
    kind: 'lower',
    title: 'The probabilistic method is born',
    who: 'Paul Erdős',
    summary:
      'A random colouring almost certainly has no large monochromatic clique, so a good colouring must exist. Half a page, no construction, and a new branch of mathematics.',
  },
  {
    year: 1955,
    kind: 'value',
    title: 'R(3,3,3) = 17 and R(4,4) = 18',
    who: 'Greenwood and Gleason',
    summary:
      'Finite fields produce the two witnesses: the Paley graph on 17 vertices, and a partition of the complete graph on 16 vertices into three Clebsch graphs.',
  },
  {
    year: 1975,
    kind: 'lower',
    title: 'Sharpening the constant',
    who: 'Joel Spencer',
    summary:
      'The Lovász local lemma improves the constant in front of 2^(k/2). The exponent itself does not move.',
  },
  {
    year: 2016,
    kind: 'machine',
    title: 'The 200 terabyte proof',
    who: 'Heule, Kullmann and Marek',
    summary:
      'A SAT solver settles the Boolean Pythagorean triples problem, showing 1 to 7824 can be two-coloured avoiding monochromatic Pythagorean triples and 7825 cannot. The proof file is 200 terabytes.',
  },
  {
    year: 2023,
    kind: 'upper',
    title: 'The 4^k barrier falls',
    who: 'Campos, Griffiths, Morris and Sahasrabudhe',
    summary:
      'The book algorithm gives R(k,k) at most 3.993^k — the first exponential improvement to the 1935 bound, after 88 years.',
  },
  {
    year: 2024,
    kind: 'upper',
    title: 'Tightened to 3.8^k',
    who: 'Gupta, Ndiaye, Norin and Wei',
    summary:
      'Optimising the parameters of the book algorithm pushes the base down further.',
  },
  {
    year: 2026,
    kind: 'machine',
    title: 'Erdős Problem 183 resolved',
    who: 'OpenAI’s Astra model',
    summary:
      'The k-colour triangle Ramsey number grows like k^Θ(k), so its k-th root diverges. Erdős offered $100 for a proof that the limit was finite. Released by OpenAI in August 2026 with a Lean proof; not yet refereed.',
  },
];

/** Erdős–Szekeres 1935: R(k,k) < 4^k. */
export const ERDOS_SZEKERES_BASE = 4;

/** Campos, Griffiths, Morris and Sahasrabudhe, 2023. */
export const CGMS_BASE = 3.993;

/** Gupta, Ndiaye, Norin and Wei, 2024. */
export const GNNW_BASE = 3.8;

/** Erdős 1947: R(k,k) > 2^(k/2), so the lower bound base is the square root of 2. */
export const ERDOS_LOWER_BASE = Math.SQRT2;

/**
 * The constant in Astra's explicit bound, 1/(6·e^38).
 *
 * Worth knowing before plotting anything: e^38 is about 3.2 × 10^16, so the
 * explicit bound does not exceed 1 until k is astronomically large. It is an
 * asymptotic statement, not a usable numeric one.
 */
export const ASTRA_EXPLICIT_CONSTANT = 1 / (6 * Math.exp(38));

/** The Erdős prize attached to Problem 183, in dollars. */
export const ERDOS_183_PRIZE = 100;
