/**
 * Fast Multiplication Module Configuration
 *
 * How little work multiplying can take. Whole numbers first (Karatsuba, Toom, transforms), then matrices:
 * Strassen's seven products, searching for schemes, the tensor behind them, approximate schemes, the
 * exponent ω and the methods that lowered it, the 2026 results that put it at 9/4, and what any of it is
 * worth on a real computer.
 */
import type { LessonInfo } from './lesson-navigation';

export const FAST_MULTIPLICATION_PAGES: LessonInfo[] = [
  {
    slug: 'three-products-instead-of-four',
    title: 'Three Products Instead of Four',
    shortTitle: 'Three for Four',
    description: 'Count the digit products of school multiplication, then save one product in four with Karatsuba’s trick and watch the saving compound down a tree',
    demoCount: 3,
  },
  {
    slug: 'multiplying-through-values',
    title: 'Multiplying Through Values',
    shortTitle: 'Through Values',
    description: 'Turn numbers into polynomials, multiply their values instead of their digits, and race the methods on numbers with tens of thousands of digits',
    demoCount: 3,
  },
  {
    slug: 'what-a-matrix-product-does',
    title: 'What a Matrix Product Does',
    shortTitle: 'Matrix Products',
    description: 'Drag two maps of the plane and see their product, turn the cube of every small product in 3D, and count the work in a moving picture',
    demoCount: 3,
  },
  {
    slug: 'rows-columns-and-blocks',
    title: 'Rows, Columns and Blocks',
    shortTitle: 'Rows and Blocks',
    description: 'Four ways to read one product, cutting matrices into blocks that multiply like numbers, and why halving alone saves nothing',
    demoCount: 3,
  },
  {
    slug: 'strassens-seven',
    title: 'Strassen’s Seven',
    shortTitle: 'Strassen’s Seven',
    description: 'Seven products where eight seemed necessary, checked on numbers you choose, raced against the ordinary method in your browser, and the additions they cost',
    demoCount: 3,
  },
  {
    slug: 'hunting-for-shortcuts',
    title: 'Hunting for Shortcuts',
    shortTitle: 'Hunting',
    description: 'Build a 2 × 2 scheme from products you choose, test any published one exactly, walk from eight products down to seven by hand with flips, and watch a random search find Strassen’s count again',
    demoCount: 4,
  },
  {
    slug: 'why-not-six',
    title: 'Why Not Six?',
    shortTitle: 'Why Not Six',
    description: 'Try to build a 2 × 2 product from six products and see every attempt fail, find what commuting numbers would allow, and see how far the small bounds still are from each other',
    demoCount: 3,
  },
  {
    slug: 'the-multiplication-tensor',
    title: 'The Multiplication Tensor',
    shortTitle: 'The Tensor',
    description: 'Turn the cube of ones that is the 2 × 2 product, cover it with seven blocks, make new schemes by symmetry, and meet tensors whose rank depends on chance',
    demoCount: 3,
  },
  {
    slug: 'almost-is-good-enough',
    title: 'Almost Is Good Enough',
    shortTitle: 'Almost',
    description: 'Two products that come as close as you like to a job needing three, Schönhage’s two-for-one, and how the error is removed exactly at the end',
    demoCount: 3,
  },
  {
    slug: 'the-exponent',
    title: 'The Exponent ω',
    shortTitle: 'The Exponent',
    description: 'Feed real schemes into a machine that turns products into exponents, propose schemes nobody has found yet, and see Schönhage’s bound come out of one equation',
    demoCount: 3,
  },
  {
    slug: 'the-laser-method',
    title: 'The Laser Method',
    shortTitle: 'Laser Method',
    description: 'Tune Coppersmith and Winograd’s construction below 2.39, and hunt for sets with no three numbers evenly spaced, which the method depends on',
    demoCount: 3,
  },
  {
    slug: 'machines-that-search',
    title: 'Machines That Search',
    shortTitle: 'Machines',
    description: 'Play the tensor game that AlphaTensor learned, run a search on larger products in your browser, and see why one famous scheme works only modulo 2',
    demoCount: 3,
  },
  {
    slug: 'nine-quarters',
    title: 'Nine Quarters',
    shortTitle: 'Nine Quarters',
    description: 'Pack several products into fewer with a vanishing ε, watch the exponent this gives fall towards 9/4, and see the cost of thin matrices',
    demoCount: 3,
  },
  {
    slug: 'the-floor',
    title: 'The Floor',
    shortTitle: 'The Floor',
    description: 'Why every method needs at least n² steps, how the 2026 lower bound compares with refereed ones, and what evidence stands behind each half of ω = 9/4',
    demoCount: 3,
  },
  {
    slug: 'fast-in-practice',
    title: 'Fast in Practice',
    shortTitle: 'In Practice',
    description: 'Simulate a cache under six loop orders and any block size, find where Strassen starts to win on your own machine, and measure the rounding it adds',
    demoCount: 3,
  },
  {
    slug: 'what-it-buys-you',
    title: 'What It Buys You',
    shortTitle: 'What It Buys',
    description: 'Count walks and triangles in a network you draw, check a product without redoing it, and have a small neural network name the shapes you sketch',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description: 'Zoom through every record for ω from 1969 to 2026 with its source and standing, add up the biggest jumps, and see how large matrices must be before a tiny exponent pays',
    demoCount: 3,
  },
];
