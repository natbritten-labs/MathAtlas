/**
 * Fermat's Last Theorem Module Configuration
 *
 * xⁿ + yⁿ = zⁿ has no solutions in positive whole numbers when n ≥ 3. The module follows the question
 * from Pythagorean triples to the 1995 proof: Fermat's descent for n = 4, the exponents that matter,
 * cubes in the Eisenstein integers, Sophie Germain's theorem, why congruences cannot decide it, Lamé
 * and Kummer, regular primes, genus and Faltings, elliptic curves and modular forms, the Frey curve,
 * Wiles, the neighbouring equations, and the computer-checked proofs of 2026.
 */
import type { LessonInfo } from './lesson-navigation';

export const FERMAT_PAGES: LessonInfo[] = [
  {
    slug: 'the-question',
    title: 'The Question in the Margin',
    shortTitle: 'The Question',
    description: 'Two squares can add to a square. Rearrange the tiles to see it, scan cubes and higher powers for near misses, and expose a sum that fools a calculator',
    demoCount: 3,
  },
  {
    slug: 'infinite-descent',
    title: 'Infinite Descent',
    shortTitle: 'Infinite Descent',
    description: 'Fermat’s own method, on fourth powers. Step down a tower of whole numbers, look for a right triangle whose area is a square, and meet a descent that ends well',
    demoCount: 3,
  },
  {
    slug: 'one-exponent-is-enough',
    title: 'One Exponent Is Enough',
    shortTitle: 'One Exponent',
    description: 'Only 4 and the odd primes matter. Reduce any exponent, see who settled it and when, and measure how many exponents a few primes take care of',
    demoCount: 3,
  },
  {
    slug: 'cubes',
    title: 'Two Cubes Never Make a Cube',
    shortTitle: 'Cubes',
    description: 'Factor in the triangular lattice of Eisenstein integers, split x³ + y³ into three factors, and test the step in Euler’s proof that needed more care',
    demoCount: 3,
  },
  {
    slug: 'sophie-germain',
    title: 'Sophie Germain’s Theorem',
    shortTitle: 'Sophie Germain',
    description: 'One auxiliary prime rules out half the problem for an exponent. Test the two conditions on a clock, fill in her table, and see why her larger plan stops',
    demoCount: 3,
  },
  {
    slug: 'clocks-are-not-enough',
    title: 'Clocks Are Not Enough',
    shortTitle: 'Clocks',
    description: 'Solve xⁿ + yⁿ ≡ zⁿ on a clock with p hours. Schur’s theorem of 1916 finds solutions for every large p, so remainders alone can never prove Fermat right',
    demoCount: 3,
  },
  {
    slug: 'when-factoring-fails',
    title: 'When Factoring Fails',
    shortTitle: 'Factoring Fails',
    description: 'Factor 6 two ways, multiply out Lamé’s factors of xᵖ + yᵖ from 1847, and compute the class numbers that show where unique factorisation breaks: at 23',
    demoCount: 3,
  },
  {
    slug: 'regular-primes',
    title: 'Regular Primes',
    shortTitle: 'Regular Primes',
    description: 'Kummer settled every regular prime exponent at once. Compute Bernoulli numbers exactly, test primes such as 37, 59 and 67, and count how often the test fails',
    demoCount: 3,
  },
  {
    slug: 'curves-and-rational-points',
    title: 'Curves and Rational Points',
    shortTitle: 'Rational Points',
    description: 'Turn whole-number solutions into points on a curve. Sweep a line round the circle, change the exponent, and see why Faltings’s finiteness theorem was not enough',
    demoCount: 3,
  },
  {
    slug: 'two-worlds-that-match',
    title: 'Two Worlds That Match',
    shortTitle: 'Two Worlds',
    description: 'Count points on an elliptic curve, multiply out a modular form, and watch the same numbers come from both. Then type a curve and find the form that matches it',
    demoCount: 3,
  },
  {
    slug: 'the-frey-curve',
    title: 'The Frey Curve',
    shortTitle: 'The Frey Curve',
    description: 'Turn A + B = C into a curve, compute its conductor, strip primes from its level, and count the holes in X₀(2) to see why nothing is there',
    demoCount: 3,
  },
  {
    slug: 'wiles',
    title: 'Wiles and the Modularity of Semistable Curves',
    shortTitle: 'Wiles',
    description: 'Seven years, a gap and a repair. Run the 3–5 switch on real curves, watch curves part company mod 3, 9 and 27, and pull a link out of the finished argument',
    demoCount: 3,
  },
  {
    slug: 'beyond-fermat',
    title: 'Beyond Fermat',
    shortTitle: 'Beyond Fermat',
    description: 'Four fifth powers do add to a fifth power. Search for Euler’s counterexamples, mix the exponents, and test Beal’s conjecture on numbers of your own',
    demoCount: 3,
  },
  {
    slug: 'checked-by-machine',
    title: 'Checked by Machine',
    shortTitle: 'Checked by Machine',
    description: 'Feed steps to a small proof checker, find the flaw in a badly worded theorem, and see what each proof of Fermat, on paper or in Lean, depends on',
    demoCount: 3,
  },
];
