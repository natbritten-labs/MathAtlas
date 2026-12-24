/**
 * Coloring the Plane module configuration.
 *
 * How many colors does the plane need, if points one unit apart may never match? (The Hadwiger–Nelson
 * problem.) The library in lib/coloring-plane/ keeps points in exact square roots, builds de Grey's graphs
 * from their descriptions, and colors them with a clause-learning solver whose answers are checked by a
 * second method. Facts that will date are in lib/coloring-plane/status.ts.
 */
import type { LessonInfo } from './lesson-navigation';

export const COLORING_THE_PLANE_PAGES: LessonInfo[] = [
  {
    slug: 'one-rule',
    title: 'One Rule',
    shortTitle: 'The Rule',
    description: 'Drop a stick one unit long on a painted plane, roll a unit circle over it, and paint your own tiles while the page hunts for two matching ends',
    demoCount: 3,
  },
  {
    slug: 'three-is-not-enough',
    title: 'Three Is Not Enough',
    shortTitle: 'Three Fail',
    description: 'Swing two diamonds until their tips are one unit apart, color the Moser spindle by hand, and turn a triangle inside a hexagon to find Golomb’s graph',
    demoCount: 3,
  },
  {
    slug: 'seven-is-enough',
    title: 'Seven Is Enough',
    shortTitle: 'Seven Work',
    description: 'Size a honeycomb so that one unit falls in the gap, see why the same recipe fails with six colors, and share out the corners when the fit is exact',
    demoCount: 3,
  },
  {
    slug: 'who-asked',
    title: 'Who Asked?',
    shortTitle: 'Who Asked',
    description: 'Follow the bounds from 1950 to today, and untangle thirty years of print that credited the wrong people',
    demoCount: 2,
  },
  {
    slug: 'a-finite-piece-decides',
    title: 'A Finite Piece Decides',
    shortTitle: 'Finite Pieces',
    description: 'Watch every coloring of a small graph die out, distil one coloring from many that disagree, and build unit-distance graphs in exact coordinates',
    demoCount: 3,
  },
  {
    slug: 'lines-strips-and-circles',
    title: 'Lines, Strips and Circles',
    shortTitle: 'Thin Places',
    description: 'Color a line with two colors, raise it into a strip and lose the second one at once, and walk round circles in unit steps',
    demoCount: 3,
  },
  {
    slug: 'how-much-one-color-can-cover',
    title: 'How Much One Color Can Cover',
    shortTitle: 'One Color',
    description: 'Shave discs to pack them closer, drop a spindle twenty thousand times, and follow the limit down past a quarter of the plane',
    demoCount: 3,
  },
  {
    slug: 'de-greys-leap',
    title: 'De Grey’s Leap',
    shortTitle: 'De Grey',
    description: 'Run the two steps of the 2018 proof that four colors are not enough, with a solver in your own browser',
    demoCount: 3,
  },
  {
    slug: 'smaller-and-smaller',
    title: 'Smaller and Smaller',
    shortTitle: 'The Race Down',
    description: 'Follow the record from 1,581 points to 440, grow the newest graphs from two seven-pointed stars, and trim a graph until you get stuck',
    demoCount: 3,
  },
  {
    slug: 'how-a-solver-proves-it',
    title: 'How a Solver Proves It',
    shortTitle: 'Solver Proofs',
    description: 'Turn a graph into switches and demands, step through a whole proof of impossibility, and try to fool the program that checks it',
    demoCount: 3,
  },
  {
    slug: 'rules-of-the-game',
    title: 'Rules of the Game',
    shortTitle: 'Which Sets?',
    description: 'Stand where three tiles meet, color a circle where the axiom of choice makes the difference, and see how the bounds shift with what counts as a color',
    demoCount: 3,
  },
  {
    slug: 'five-is-not-enough',
    title: 'Is Five Enough?',
    shortTitle: 'The 2026 Proof',
    description: 'Follow the argument OpenAI released in October 2026, checked in Lean and not yet refereed, and work through two of its last steps',
    demoCount: 3,
  },
  {
    slug: 'other-spaces',
    title: 'Other Spaces',
    shortTitle: 'Other Spaces',
    description: 'Walk among points with rational coordinates, paint a sphere in exactly four colors, and climb through the dimensions',
    demoCount: 3,
  },
  {
    slug: 'near-misses',
    title: 'Near Misses',
    shortTitle: 'Near Misses',
    description: 'Color the plane with six colors and one odd rule, with four colors and small gaps, and hunt for matching points at odd distances',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description: 'What is proved, claimed and open about the chromatic number of the plane, with dates and sources, and what each kind of news would change',
    demoCount: 2,
  },
];
