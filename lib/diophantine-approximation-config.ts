/**
 * Diophantine Approximation Module Configuration
 *
 * How closely can fractions approach an irrational number, and what does the answer say about the
 * number? The module computes everything live, in exact BigInt arithmetic: Dirichlet’s pigeonhole,
 * continued fractions and best approximations, Farey sequences, Ford circles and the Stern–Brocot
 * tree, Hurwitz’s √5 and the Markov numbers, Liouville’s transcendental numbers, the exponent race
 * from Liouville to Roth, why Roth’s theorem is ineffective, Thue equations, Baker’s linear forms in
 * logarithms, lattice reduction and the subspace theorem, irrationality measures and Apéry’s ζ(3),
 * the metric theory, Littlewood’s conjecture, and where the subject stands.
 */
import type { LessonInfo } from './lesson-navigation';

export const DIOPHANTINE_PAGES: LessonInfo[] = [
  {
    slug: 'how-close-can-a-fraction-get',
    title: 'How Close Can a Fraction Get?',
    shortTitle: 'How Close?',
    description:
      'Sweep the denominators q and watch |α − p/q| against 1/q². Dirichlet’s pigeonhole argument guarantees infinitely many fractions inside that line, for every irrational',
    demoCount: 3,
  },
  {
    slug: 'continued-fractions',
    title: 'Continued Fractions and Best Approximations',
    shortTitle: 'Continued Fractions',
    description:
      'Expand π, e and ∛2 to a hundred certain partial quotients, watch the convergents close in from both sides, and find the semiconvergents that are best approximations too',
    demoCount: 3,
  },
  {
    slug: 'farey-and-ford-circles',
    title: 'Farey Sequences and Ford Circles',
    shortTitle: 'Farey and Ford',
    description:
      'Three maps of where the fractions sit: Farey sequences built by mediants, Ford circles that touch but never overlap, and the Stern–Brocot tree, where a number’s path is its continued fraction',
    demoCount: 3,
  },
  {
    slug: 'the-golden-ratio-is-hardest',
    title: 'The Golden Ratio Is Hardest',
    shortTitle: 'Hurwitz and Markov',
    description:
      'Hurwitz’s √5 is best possible because of φ. Climb the tree of Markov triples x² + y² + z² = 3xyz and compute the Lagrange spectrum from each one’s continued fraction',
    demoCount: 3,
  },
  {
    slug: 'liouville-numbers',
    title: 'Liouville Numbers',
    shortTitle: 'Liouville',
    description:
      'An algebraic number of degree d cannot be approximated better than c/q^d. Liouville’s constant Σ10^(−n!) can, so it is transcendental: the first number proved to be',
    demoCount: 3,
  },
  {
    slug: 'thue-siegel-roth',
    title: 'Thue, Siegel and Roth',
    shortTitle: 'Thue–Siegel–Roth',
    description:
      'The exponent race from Liouville’s d to Roth’s 2 + ε. Count the solutions of |α − p/q| < q^(−μ) for ∛2 and other algebraic numbers out to 10¹⁰⁰',
    demoCount: 3,
  },
  {
    slug: 'ineffectivity',
    title: 'Ineffectivity',
    shortTitle: 'Ineffectivity',
    description:
      'Roth’s theorem bounds how many exceptions there are but not how large. See why the proof cannot find the last one, and what an effective result lets you certify',
    demoCount: 3,
  },
  {
    slug: 'thue-equations',
    title: 'Thue Equations',
    shortTitle: 'Thue Equations',
    description:
      'x³ − 2y³ = m has finitely many solutions. Search for them on the curve, solve the equation completely with an explicit measure of ∛2, and compare the bounds with the answers',
    demoCount: 3,
  },
  {
    slug: 'linear-forms-in-logarithms',
    title: 'Linear Forms in Logarithms',
    shortTitle: 'Baker’s Theory',
    description:
      'How close can 2^a come to 3^b? Baker’s bounds, cut down by a continued fraction to a short search, and the class number one problem and perfect powers in the Fibonacci sequence',
    demoCount: 4,
  },
  {
    slug: 'the-subspace-theorem',
    title: 'The Subspace Theorem',
    shortTitle: 'Subspace Theorem',
    description:
      'Approximate √2 and √3 with one denominator, find the best q by lattice reduction, and solve S-unit equations: Schmidt’s higher-dimensional Roth and its uses',
    demoCount: 3,
  },
  {
    slug: 'irrationality-measures',
    title: 'Irrationality Measures',
    shortTitle: 'Irrationality Measures',
    description:
      'The exponent μ(α) for e, π, log 2 and ζ(3): the records, the 2026 results, and Apéry’s sequences showing live why ζ(3) is irrational',
    demoCount: 3,
  },
  {
    slug: 'metric-theory',
    title: 'Almost Every Number',
    shortTitle: 'Metric Theory',
    description:
      'Sample random reals and test the predictions: the Gauss–Kuzmin law, Khinchin’s and Lévy’s constants, Khintchine’s theorem and the Duffin–Schaeffer conjecture',
    demoCount: 3,
  },
  {
    slug: 'littlewoods-conjecture',
    title: 'Littlewood’s Conjecture',
    shortTitle: 'Littlewood',
    description:
      'Does q·‖qα‖·‖qβ‖ always get arbitrarily small? Run it to ten million for pairs of badly approximable numbers, and try the p-adic version',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'A dated status board: what is effective and what is not, the best irrationality measures, and the December 2026 Lean proofs of effective Roth, Ridout and subspace theorems, not yet refereed',
    demoCount: 3,
  },
];
