/**
 * Measure Theory module configuration
 *
 * How big is a set, and what goes wrong if every set must have a size? Everything is computed in the
 * browser from lib/measure-theory/: certified area bounds, exact Cantor arithmetic, the free group in
 * whole-number matrices, integrals by strips and by layers, dual norms, covers and exact shuffles.
 */
import type { LessonInfo } from './lesson-navigation';

export const MEASURE_THEORY_PAGES: LessonInfo[] = [
  {
    slug: 'why-measure-is-hard',
    title: 'Why Measure Is Hard',
    shortTitle: 'Why It Is Hard',
    description:
      'Cut any polygon you draw into pieces that rebuild a square, stretch a line without adding a point, and cover every fraction with crumbs of length: the puzzles that a theory of size has to survive',
    demoCount: 3,
  },
  {
    slug: 'sigma-algebras',
    title: 'Sigma-Algebras',
    shortTitle: 'σ-Algebras',
    description:
      'Which questions may be asked about a point? Overlap circles and count the answers, complete a family of sets rule by rule, and watch endless unions make sets that no finite one can',
    demoCount: 3,
  },
  {
    slug: 'lebesgue-measure',
    title: 'Lebesgue Measure',
    shortTitle: 'Lebesgue Measure',
    description:
      'Draw a region or pick a fractal and squeeze it between boxes from inside and out, stretch it by a linear map, and put a magnifying lens on any point of it',
    demoCount: 3,
  },
  {
    slug: 'building-measures',
    title: 'Building Measures',
    shortTitle: 'Building Measures',
    description:
      'Set the prices of a few tiles and see which sets pass Carathéodory’s test, turn any rising curve into a way of weighing intervals, and split a unit of mass for ever',
    demoCount: 3,
  },
  {
    slug: 'cantor-set',
    title: 'The Cantor Set and the Devil’s Staircase',
    shortTitle: 'The Cantor Set',
    description:
      'Zoom fifty levels into dust by exact arithmetic, climb a staircase that is level almost everywhere, add the dust to itself, and build dust of any length you like',
    demoCount: 4,
  },
  {
    slug: 'non-measurable-sets',
    title: 'Non-Measurable Sets',
    shortTitle: 'Non-Measurable Sets',
    description:
      'Choose one point from every class and tile a circle with the result, slide a set over itself until it must overlap, and attach a switch to every binary digit',
    demoCount: 3,
  },
  {
    slug: 'banach-tarski',
    title: 'The Banach–Tarski Paradox',
    shortTitle: 'Banach–Tarski',
    description:
      'Walk the free group on a sphere, turn one piece and see it swell into three, find out where choice enters, and learn why the same trick fails in the plane',
    demoCount: 4,
  },
  {
    slug: 'measurable-functions',
    title: 'Measurable Functions',
    shortTitle: 'Measurable Functions',
    description:
      'Drag a band of heights and light up where a function lands in it, build any function from steps, and buy uniform convergence for a sliver of length',
    demoCount: 3,
  },
  {
    slug: 'lebesgue-integration',
    title: 'The Lebesgue Integral',
    shortTitle: 'The Integral',
    description:
      'Count the same money by strips and by layers, race the two on functions where one of them fails, and pour a graph into order without changing its area',
    demoCount: 3,
  },
  {
    slug: 'convergence-theorems',
    title: 'The Convergence Theorems',
    shortTitle: 'Convergence Theorems',
    description:
      'When may a limit pass through an integral? Break each great theorem by switching off its hypothesis, map where area escapes, and play against Fatou',
    demoCount: 3,
  },
  {
    slug: 'modes-of-convergence',
    title: 'Modes of Convergence',
    shortTitle: 'Modes of Convergence',
    description:
      'Ten sequences that shrink in different ways, a live map of what implies what, and a hunt for the subsequence that Riesz promised',
    demoCount: 3,
  },
  {
    slug: 'product-measures-and-fubini',
    title: 'Product Measures and Fubini’s Theorem',
    shortTitle: 'Fubini',
    description:
      'Slice a landscape both ways and weigh it, keep a ledger whose two totals disagree, and measure balls in every dimension',
    demoCount: 3,
  },
  {
    slug: 'densities-and-radon-nikodym',
    title: 'Densities and the Radon–Nikodym Theorem',
    shortTitle: 'Densities',
    description:
      'Mix smooth mass, a point and dust, then try to read off a density; sample a measure that has none; and make the best guess from partial knowledge',
    demoCount: 3,
  },
  {
    slug: 'lp-spaces',
    title: 'L^p Spaces',
    shortTitle: 'L^p Spaces',
    description:
      'Morph a diamond into a circle and a square, feel Hölder’s inequality with a supporting line, turn unit balls in space, and drop a function onto a subspace',
    demoCount: 4,
  },
  {
    slug: 'hausdorff-measure',
    title: 'Hausdorff Measure and Dimension',
    shortTitle: 'Hausdorff Measure',
    description:
      'Price a cover by a power of its sizes and watch the total jump from infinity to zero, find the cheapest cover of your own drawing, and weigh dust with a ball',
    demoCount: 3,
  },
  {
    slug: 'probability-as-measure',
    title: 'Probability as Measure',
    shortTitle: 'Probability',
    description:
      'See events about coin tosses as subsets of a line, ask what happens infinitely often, and give a series random signs and find that chance leaves no doubt',
    demoCount: 3,
  },
  {
    slug: 'mixing-and-recurrence',
    title: 'Mixing and Recurrence',
    shortTitle: 'Mixing and Recurrence',
    description:
      'Scramble a picture until it comes back, compare averages over time and space, and time how long a set waits for its points to return',
    demoCount: 3,
  },
];
