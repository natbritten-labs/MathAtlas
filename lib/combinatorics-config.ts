/**
 * Combinatorics & Counting Module Configuration
 *
 * How to count what could never be listed, and why two collections that look nothing alike can have
 * the same size. Counts are exact (BigInt) and computed in lib/combinatorics/: bijections on Catalan
 * objects, a small language of counting problems with its series and closed forms, exact samplers for
 * tilings and tableaux, determinants for paths, siteswap patterns, Pólya's cycle index, finite planes
 * and Latin squares.
 */
import type { LessonInfo } from './lesson-navigation';

export const COMBINATORICS_PAGES: LessonInfo[] = [
  {
    slug: 'counting-principles',
    title: 'Counting Without Listing',
    shortTitle: 'Counting Principles',
    description: 'Grow and prune a tree of choices, open a catalogue of codes too long to read at any page, and seat friends round a table that may be turned',
    demoCount: 3,
  },
  {
    slug: 'pigeonhole-and-extremes',
    title: 'The Pigeonhole Principle and Extremes',
    shortTitle: 'Pigeonholes and Extremes',
    description: 'How many can you have before something is forced? Points with no three in line, numbers whose sums never collide, and families in which no set holds another',
    demoCount: 3,
  },
  {
    slug: 'permutations',
    title: 'Permutations',
    shortTitle: 'Permutations',
    description: 'Untangle a rearrangement into loops, find out how many shuffles mix a deck, and ring every order of a set of bells without a repeat',
    demoCount: 3,
  },
  {
    slug: 'combinations',
    title: 'Combinations and Pascal’s Triangle',
    shortTitle: 'Combinations',
    description: 'Fall into Pascal’s triangle through any modulus, count the routes through a city with closed corners, and cut a cube into the binomial theorem',
    demoCount: 3,
  },
  {
    slug: 'identities',
    title: 'Identities and Why They Hold',
    shortTitle: 'Identities',
    description: 'Cut a grid of routes with a fence to prove Vandermonde’s identity, share out sweets with stars and bars, and let a detective find the rule behind a sum',
    demoCount: 3,
  },
  {
    slug: 'catalan-numbers',
    title: 'Catalan Numbers',
    shortTitle: 'Catalan Numbers',
    description: 'One object in seven costumes that change together, the reflection that counts them all, and the solid whose corners are the ways to bracket a product',
    demoCount: 3,
  },
  {
    slug: 'partitions',
    title: 'Integer Partitions',
    shortTitle: 'Partitions',
    description: 'Drag the edge of a Ferrers diagram, turn odd parts into different parts and back, watch huge random partitions take one shape, and sort them into five equal piles',
    demoCount: 4,
  },
  {
    slug: 'inclusion-exclusion',
    title: 'Inclusion and Exclusion',
    shortTitle: 'Inclusion–Exclusion',
    description: 'Correct an overcount with circles you can move, forbid squares on a board and count what is left, and sieve a wheel of numbers down to Euler’s totient',
    demoCount: 3,
  },
  {
    slug: 'generating-functions',
    title: 'Generating Functions',
    shortTitle: 'Generating Functions',
    description: 'Write down what an object is made of and a machine finds its counts, its equation, its closed form and its growth; then make change, and relabel a pair of dice',
    demoCount: 3,
  },
  {
    slug: 'recurrences-and-growth',
    title: 'Recurrences and Growth',
    shortTitle: 'Recurrences and Growth',
    description: 'Drag the roots of a recurrence and watch its sequence swing, tile a strip with your own pieces, and pull one coefficient out of a function by walking round a circle',
    demoCount: 3,
  },
  {
    slug: 'tilings',
    title: 'Random Tilings',
    shortTitle: 'Tilings',
    description: 'Shuffle an Aztec diamond until its corners freeze, pile boxes in a corner and see a hexagon tiled, and count the domino tilings of any region with one determinant',
    demoCount: 3,
  },
  {
    slug: 'paths-and-determinants',
    title: 'Paths and Determinants',
    shortTitle: 'Paths and Determinants',
    description: 'Swap the tails of two paths that meet and see a determinant count the ones that never do, in a network whose every minor is a sum over routes',
    demoCount: 3,
  },
  {
    slug: 'young-tableaux-and-growing-shapes',
    title: 'Young Tableaux and Growing Shapes',
    shortTitle: 'Young Tableaux',
    description: 'Drag the points of a permutation while its two tableaux follow, count fillings with hooks, and grow a random shape until its edge settles into a known curve',
    demoCount: 3,
  },
  {
    slug: 'juggling',
    title: 'The Mathematics of Juggling',
    shortTitle: 'Juggling',
    description: 'Type a pattern and see it juggled, lay out cards that make every pattern exactly once, and walk through the map of everything a juggler can do next',
    demoCount: 3,
  },
  {
    slug: 'counting-up-to-symmetry',
    title: 'Counting up to Symmetry',
    shortTitle: 'Counting up to Symmetry',
    description: 'Paint a bracelet and see all its disguises gather, read the whole inventory of painted cubes from one polynomial, and build every carbon skeleton',
    demoCount: 3,
  },
  {
    slug: 'designs-and-finite-planes',
    title: 'Designs and Finite Planes',
    shortTitle: 'Designs and Planes',
    description: 'Draw a geometry with seven points, turn a clock whose marks make every difference once, find the one symbol two cards share, and send fifteen people walking for a week',
    demoCount: 4,
  },
  {
    slug: 'latin-squares',
    title: 'Latin Squares',
    shortTitle: 'Latin Squares',
    description: 'Arrange Euler’s thirty-six officers as well as anyone can, fill a square row by row without ever getting stuck, and count the ways to finish a sudoku',
    demoCount: 3,
  },
];
