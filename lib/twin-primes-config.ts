/**
 * Twin Primes Module Configuration
 *
 * 3 and 5, 11 and 13, 101 and 103: primes two apart. The twin prime conjecture says there are
 * infinitely many, and it is still open. The module computes everything live: the pairs and why
 * they sit at 6n ± 1, π₂(x) against the Hardy–Littlewood prediction, the twin prime constant, Brun's
 * constant, the sieves and the parity problem that stops them, Chen's theorem, admissible tuples,
 * the 2013 breakthroughs of Zhang and Maynard–Tao, gaps large and small, record twin primes,
 * twin primes over finite fields, and where the problem stands at the end of 2026.
 */
import type { LessonInfo } from './lesson-navigation';

export const TWIN_PRIMES_PAGES: LessonInfo[] = [
  {
    slug: 'pairs-of-primes',
    title: 'Pairs of Primes',
    shortTitle: 'Pairs of Primes',
    description:
      'Light up the primes two apart on a number line and a spiral, see why every pair after (3, 5) straddles a multiple of 6, and why 2 is the smallest gap that can repeat',
    demoCount: 3,
  },
  {
    slug: 'counting-twins',
    title: 'Counting Twins',
    shortTitle: 'Counting Twins',
    description:
      'Count π₂(x) live up to 10⁸, set it against the Hardy–Littlewood prediction 2C₂∫dt/(log t)², and read the published counts all the way to 10¹⁹',
    demoCount: 3,
  },
  {
    slug: 'the-twin-prime-constant',
    title: 'The Twin Prime Constant',
    shortTitle: 'C₂',
    description:
      'C₂ = ∏(1 − 1/(p − 1)²) ≈ 0.6601618. Build it one prime at a time from local factors, watch the product converge, and check it with random numbers',
    demoCount: 3,
  },
  {
    slug: 'bruns-constant',
    title: 'Brun’s Constant',
    shortTitle: 'Brun’s Constant',
    description:
      'The reciprocals of the twin primes add up to a finite number, B₂ ≈ 1.90216. Sum them live, extrapolate, and meet the computation that found the Pentium division bug',
    demoCount: 3,
  },
  {
    slug: 'sieving-for-twins',
    title: 'Sieving for Twins',
    shortTitle: 'Sieving',
    description:
      'Strike out two residue classes for every prime, count what survives with Legendre’s identity, and see why Brun’s sieve gives an upper bound of the right size but no lower bound',
    demoCount: 3,
  },
  {
    slug: 'the-parity-problem',
    title: 'The Parity Problem',
    shortTitle: 'Parity',
    description:
      'Selberg’s obstruction: a sieve cannot tell numbers with an odd number of prime factors from those with an even number. See it happen, and why it blocks gap 2',
    demoCount: 3,
  },
  {
    slug: 'chens-theorem',
    title: 'Chen’s Theorem',
    shortTitle: 'Chen',
    description:
      'Infinitely many primes p have p + 2 prime or a product of two primes. Find Chen primes live and compare how common they are with the twins',
    demoCount: 3,
  },
  {
    slug: 'admissible-tuples',
    title: 'Admissible Tuples',
    shortTitle: 'Admissible Tuples',
    description:
      'Cousins, sexy primes, triplets and quadruplets: check which patterns primes can repeat, search for the narrowest admissible tuples, and test the Hardy–Littlewood k-tuple conjecture',
    demoCount: 3,
  },
  {
    slug: 'gpy-and-zhang',
    title: 'GPY and Zhang',
    shortTitle: 'GPY and Zhang',
    description:
      'Goldston, Pintz and Yıldırım’s weights, the level of distribution, Bombieri–Vinogradov, and how Yitang Zhang got past the barrier to prove gaps below 70 million in 2013',
    demoCount: 3,
  },
  {
    slug: 'maynard-tao-and-polymath',
    title: 'Maynard, Tao and Polymath',
    shortTitle: 'Maynard–Tao',
    description:
      'Multidimensional sieve weights and the variational problem M_k. Optimise a small M_k live, follow the race from 70 million to 246, and check the width-246 tuple',
    demoCount: 3,
  },
  {
    slug: 'gaps-large-and-small',
    title: 'Gaps Large and Small',
    shortTitle: 'Gaps',
    description:
      'A live histogram of prime gaps, the jumping champions, the table of maximal gaps against Cramér’s model, and the large-gap theorems of Ford, Green, Konyagin, Maynard and Tao',
    demoCount: 3,
  },
  {
    slug: 'hunting-record-twins',
    title: 'Hunting Record Twins',
    shortTitle: 'Record Twins',
    description:
      'Twin primes of the form k·2ⁿ ± 1: sieve candidates, run Proth and Lucas–Lehmer–Riesel tests in BigInt, and browse the twenty largest twins known',
    demoCount: 3,
  },
  {
    slug: 'twins-in-other-worlds',
    title: 'Twins in Other Worlds',
    shortTitle: 'Other Worlds',
    description:
      'Twin primes among polynomials over a finite field, where Sawin and Shusterman proved the conjecture for large fields. Count twin irreducible polynomials live against the prediction',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'A dated status board: the conjecture is open, 246 is the published bound, and every lower bound claimed since August 2026. What would follow from Elliott–Halberstam, and why 2 needs a new idea',
    demoCount: 3,
  },
];
