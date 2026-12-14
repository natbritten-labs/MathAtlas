/**
 * The Collatz Conjecture Module Configuration
 *
 * Halve an even number, triple an odd one and add one: does every start reach 1? Everything is
 * computed live by lib/collatz/: hailstone flights in BigInt, delay and peak records, the tree of
 * numbers that reach 1, the 3/4 heuristic and random-walk models, Terras's parity vectors, the
 * search for cycles and the continued fraction of log₂ 3, a chunked verifier with residue sieves,
 * 5n + 1 and 3n − 1, FRACTRAN and Conway's undecidable generalisations, negative and 2-adic
 * integers and the Collatz fractal, Tao's almost-all theorem, Benford's law, busy beaver
 * cryptids, and a dated status board.
 */
import type { LessonInfo } from './lesson-navigation';

export const COLLATZ_CONJECTURE_PAGES: LessonInfo[] = [
  {
    slug: 'three-n-plus-one',
    title: 'Three n Plus One',
    shortTitle: '3n + 1',
    description:
      'Halve it if even, triple it and add one if odd. Run the rule on any number you type, watch 27 climb to 9232 before it falls, and meet the conjecture that every start reaches 1',
    demoCount: 3,
  },
  {
    slug: 'hailstone-flights',
    title: 'Hailstone Flights',
    shortTitle: 'Hailstone Flights',
    description:
      'Stopping times, heights and peaks computed live: delay and peak records recomputed in the browser against the published tables, and the banded scatter of stopping times',
    demoCount: 3,
  },
  {
    slug: 'the-collatz-tree',
    title: 'The Collatz Tree',
    shortTitle: 'The Tree',
    description:
      'Run the rule backwards from 1 and grow the tree of every number that reaches it, see which residues never branch, and draw the Collatz coral from real orbits',
    demoCount: 3,
  },
  {
    slug: 'why-it-should-be-true',
    title: 'Why It Should Be True',
    shortTitle: 'The Heuristic',
    description:
      'Each odd step multiplies by about 3/4 on average, so orbits should drift down. Random walks against real trajectories, and predicted stopping times against the data',
    demoCount: 3,
  },
  {
    slug: 'parity-vectors',
    title: 'Parity Vectors',
    shortTitle: 'Parity Vectors',
    description:
      'The first k steps of n depend only on n mod 2ᵏ, and every pattern of evens and odds happens exactly once. Terras’s theorem checked live, and why almost every n eventually drops',
    demoCount: 3,
  },
  {
    slug: 'the-hunt-for-cycles',
    title: 'The Hunt for Cycles',
    shortTitle: 'Cycles',
    description:
      'A cycle needs 2ᵃ close to 3ᵇ, which ties it to the continued fraction of log₂ 3. Steiner’s theorem, the m-cycle bounds and a live cycle search',
    demoCount: 4,
  },
  {
    slug: 'checking-by-computer',
    title: 'Checking by Computer',
    shortTitle: 'Verification',
    description:
      'How every number up to 2⁷¹ was checked: sieving residue classes mod 2ᵏ, skipping numbers known to drop, and a live verifier that measures its own speed',
    demoCount: 3,
  },
  {
    slug: 'other-rules',
    title: 'Other Rules',
    shortTitle: 'Other Rules',
    description:
      '5n + 1 with its cycles and orbits that seem to escape, 3n − 1 with three cycles, and qn + 1 for other q: why 3 is the multiplier on the edge',
    demoCount: 3,
  },
  {
    slug: 'fractran-and-undecidability',
    title: 'FRACTRAN and Undecidability',
    shortTitle: 'Undecidability',
    description:
      'Conway’s generalised Collatz maps can run any program. PRIMEGAME producing the primes live, and why the general question is undecidable',
    demoCount: 3,
  },
  {
    slug: 'beyond-the-integers',
    title: 'Beyond the Integers',
    shortTitle: 'Beyond the Integers',
    description:
      'Negative numbers and their three cycles, the 2-adic integers where the map is a shift, rationals with odd denominators, and the Collatz fractal in the complex plane',
    demoCount: 3,
  },
  {
    slug: 'almost-all',
    title: 'Almost All',
    shortTitle: 'Almost All',
    description:
      'Terras, Korec, Krasikov–Lagarias and Tao’s 2019 theorem: almost every orbit gets below any bound that grows to infinity. Syracuse valuations against the geometric law, why logarithmic density, and the theorem tested on 300-digit orbits',
    demoCount: 3,
  },
  {
    slug: 'benford-and-the-statistics-of-orbits',
    title: 'Benford and the Statistics of Orbits',
    shortTitle: 'Statistics',
    description:
      'Leading digits of hailstone values follow Benford’s law and stopping times spread like a random walk’s first passage. Both measured live against the predictions, with the mantissa circle showing why',
    demoCount: 3,
  },
  {
    slug: 'collatz-and-the-busy-beaver',
    title: 'Collatz and the Busy Beaver',
    shortTitle: 'Busy Beaver',
    description:
      'De Mol’s tag system that computes Collatz, the busy beaver champions run live up to BB(5) = 47,176,870, and Antihydra: a six-state machine whose halting is a Collatz-like open problem',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'A dated status board for December 2026: what is proved, checked and claimed, the prizes, and two natural proof strategies run until they break',
    demoCount: 3,
  },
];
