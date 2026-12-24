/**
 * Goldbach's Conjecture module configuration.
 *
 * Is every even number above 2 a sum of two primes? The library in lib/goldbach/ counts the ways
 * exactly, by adding and by Fourier transform, splits numbers of 24 digits, computes the
 * Hardy–Littlewood prediction, runs the circle method on a real circle of sample points, and sieves.
 * Facts that will date are in lib/goldbach/status.ts.
 */
import type { LessonInfo } from './lesson-navigation';

export const GOLDBACH_CONJECTURE_PAGES: LessonInfo[] = [
  {
    slug: 'a-note-in-the-margin',
    title: 'A Note in the Margin',
    shortTitle: 'The Question',
    description: 'Split any even number into two primes, compare what Goldbach and Euler really wrote in 1742, and see why the versions say the same thing',
    demoCount: 3,
  },
  {
    slug: 'splitting-even-numbers',
    title: 'Splitting Even Numbers',
    shortTitle: 'Splitting',
    description: 'Add primes in a table and watch the even numbers fill in, slide one row of primes past another, and count every pair in two unrelated ways',
    demoCount: 3,
  },
  {
    slug: 'goldbachs-comet',
    title: 'Goldbach’s Comet',
    shortTitle: 'The Comet',
    description: 'Plot the number of ways for every even number, zoom into the bands, fold them onto one curve, and follow the lower edge as it climbs',
    demoCount: 3,
  },
  {
    slug: 'why-it-should-be-true',
    title: 'Why It Should Be True',
    shortTitle: 'Why Believe It',
    description: 'Replace the primes by coin flips, work out the chance that an exception is still hiding, and meet a pattern that held for 906 million numbers before it broke',
    demoCount: 3,
  },
  {
    slug: 'the-singular-series',
    title: 'The Singular Series',
    shortTitle: 'Singular Series',
    description: 'Why 30 is easier to split than 32: work with remainders one prime at a time, multiply the factors, and test the Hardy–Littlewood formula against exact counts',
    demoCount: 3,
  },
  {
    slug: 'checking-by-computer',
    title: 'Checking by Computer',
    shortTitle: 'By Computer',
    description: 'Split even numbers with twenty digits, clear a window with a handful of small primes, and chase the record holders on the way to 4 × 10¹⁸',
    demoCount: 3,
  },
  {
    slug: 'three-primes',
    title: 'Three Primes',
    shortTitle: 'Three Primes',
    description: 'The weak conjecture is a theorem: count sums of three primes, watch “large enough” shrink from Vinogradov to Helfgott, and climb a ladder of primes to the rest',
    demoCount: 3,
  },
  {
    slug: 'the-circle-method',
    title: 'The Circle Method',
    shortTitle: 'Circle Method',
    description: 'Send every prime round a circle, see peaks appear at simple fractions, and rebuild the count of prime pairs from the arcs you choose',
    demoCount: 3,
  },
  {
    slug: 'why-two-is-harder-than-three',
    title: 'Why Two Is Harder Than Three',
    shortTitle: 'Two or Three',
    description: 'The same arcs prove one theorem and miss the other: bound the leftover part of the circle, change the number of primes, and see what the errors really do',
    demoCount: 3,
  },
  {
    slug: 'almost-all-even-numbers',
    title: 'Almost All Even Numbers',
    shortTitle: 'Almost All',
    description: 'Exceptions, if there are any, are rare. See exceptional sets that exist, average the error over every number at once, and follow the exponent from 1937 to 2026',
    demoCount: 3,
  },
  {
    slug: 'chens-theorem',
    title: 'Chen’s Theorem',
    shortTitle: 'Chen',
    description: 'A prime plus a number with at most two prime factors: count both kinds of partner, run Chen’s weights, and trace fifty years from 9 + 9 to 1 + 2',
    demoCount: 3,
  },
  {
    slug: 'the-parity-barrier',
    title: 'The Parity Barrier',
    shortTitle: 'Parity',
    description: 'Sieve for prime pairs, compare two worlds a sieve cannot tell apart, and try to guess whether a number has an odd or even count of prime factors',
    demoCount: 3,
  },
  {
    slug: 'sums-of-few-primes',
    title: 'Sums of a Few Primes',
    shortTitle: 'Few Primes',
    description: 'How many primes are always enough? Add sets and watch their density grow as Schnirelmann did, and follow the answer from 800,000 down to four',
    demoCount: 3,
  },
  {
    slug: 'cousins-of-the-conjecture',
    title: 'Cousins of the Conjecture',
    shortTitle: 'Cousins',
    description: 'Lemoine’s version for odd numbers, a version in the complex plane, and polynomials, where one version is a two-line theorem and another needed deep geometry',
    demoCount: 4,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description: 'What is proved, what is claimed and what is open, dated and sourced, with a map of what each assumption would give and a test for any number you type',
    demoCount: 3,
  },
];
