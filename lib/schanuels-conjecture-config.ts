/**
 * Schanuel's Conjecture module configuration.
 *
 * How free are the numbers made with the exponential function? The library in lib/schanuel/ keeps numbers in
 * exact form (algebraic coefficients on products of exponentials, logarithms and π), encloses them in intervals
 * of whole numbers, and finds relations by lattice reduction. Facts that will date are in lib/schanuel/status.ts.
 */
import type { LessonInfo } from './lesson-navigation';

export const SCHANUEL_PAGES: LessonInfo[] = [
  {
    slug: 'one-perfect-coincidence',
    title: 'One Perfect Coincidence',
    shortTitle: 'Coincidence',
    description: 'Steer an exponent until e to the power πi lands exactly on −1, fly among the algebraic numbers, and rank the near misses made from e and π',
    demoCount: 3,
  },
  {
    slug: 'algebraic-or-transcendental',
    title: 'Algebraic or Transcendental?',
    shortTitle: 'Two Kinds',
    description: 'Dive a hundred decimal places towards a number and see whether a star is waiting, build a number that no list contains, and add roots that stay algebraic',
    demoCount: 3,
  },
  {
    slug: 'hermite-and-e',
    title: 'Hermite and e',
    shortTitle: 'Hermite and e',
    description: 'Trap q!·e between two whole numbers, then run the 1873 proof on your own polynomial until a whole number and a tiny leftover cannot cancel',
    demoCount: 3,
  },
  {
    slug: 'squaring-the-circle',
    title: 'Squaring the Circle',
    shortTitle: 'The Circle',
    description: 'Carry the proof from e to π by pretending that π is a root, build squares that fool the eye, and see two kinds of point share a circle without meeting',
    demoCount: 3,
  },
  {
    slug: 'powers-like-two-to-root-two',
    title: 'Powers Like Two to the Root Two',
    shortTitle: 'Strange Powers',
    description: 'See every value of a power like i to the i, count the fractions that a curve passes through, and place the zeros of a sum of exponentials',
    demoCount: 3,
  },
  {
    slug: 'logarithms-of-algebraic-numbers',
    title: 'Logarithms of Algebraic Numbers',
    shortTitle: 'Logarithms',
    description: 'Find out which logarithms are new, look at the web of every link that could exist between them, and let three dials draw a shape',
    demoCount: 3,
  },
  {
    slug: 'counting-free-numbers',
    title: 'Counting Free Numbers',
    shortTitle: 'Free Numbers',
    description: 'See the number of free quantities as the dimension of a shape, race two ways of counting, and catch e + π and eπ in a pincer',
    demoCount: 3,
  },
  {
    slug: 'the-conjecture',
    title: 'Schanuel’s Conjecture Itself',
    shortTitle: 'The Conjecture',
    description: 'Feed numbers to a machine that says what the conjecture forces and why, sort numbers into four boxes, and look for grid points on a plane of relations',
    demoCount: 3,
  },
  {
    slug: 'what-would-follow',
    title: 'What Would Follow',
    shortTitle: 'What Follows',
    description: 'Grow a family of numbers that are all free of each other, ask about any number you can type, and see how large the denominator of e + π would have to be',
    demoCount: 3,
  },
  {
    slug: 'four-and-six-exponentials',
    title: 'Four and Six Exponentials',
    shortTitle: 'Six Exponentials',
    description: 'Hunt for a t that makes two powers whole at once, fill a grid that can never be all algebraic, and turn a ray among the logarithms',
    demoCount: 3,
  },
  {
    slug: 'hunting-for-relations',
    title: 'Hunting for Relations',
    shortTitle: 'Relation Hunter',
    description: 'Search for hidden equations with up to 150 digits, meet powers of e that are almost whole, and straighten a lattice by hand',
    demoCount: 3,
  },
  {
    slug: 'the-version-for-functions',
    title: 'The Version for Functions',
    shortTitle: 'For Functions',
    description: 'Nail an algebraic curve to the graph of the exponential, wind a path around a torus, and count free functions exactly',
    demoCount: 3,
  },
  {
    slug: 'the-perfect-exponential',
    title: 'The Perfect Exponential',
    shortTitle: 'Perfect Exponential',
    description: 'Find every complex number with e to the z equal to z, count where a curve meets the exponential, and build a field that never breaks the rule',
    demoCount: 3,
  },
  {
    slug: 'deciding-real-exponentials',
    title: 'Deciding Real Exponentials',
    shortTitle: 'Can It Be Decided?',
    description: 'Test whether a number is exactly zero, prove how many solutions an equation has, and compare the tame exponential with the wild sine',
    demoCount: 3,
  },
  {
    slug: 'periods-and-p-adic-cousins',
    title: 'Periods and p-adic Cousins',
    shortTitle: 'Periods and Cousins',
    description: 'Get any number by walking around zero, see where three series of Ramanujan free π, e to the π and Γ(1/4), and take exponentials in the p-adic world',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description: 'See what was settled in any year since 1870, follow what each claim would imply, and find out what a computer check covers and what it can’t',
    demoCount: 3,
  },
];
