/**
 * Number Theory Learning Path Configuration
 * Defines the structure and navigation for the Number Theory educational pages
 */

interface NumberTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const NUMBER_THEORY_PAGES: NumberTheoryPageInfo[] = [
  {
    slug: 'divisibility',
    title: 'Divisibility & Prime Numbers',
    shortTitle: 'Divisibility',
    description: 'Explore the building blocks of integers: divisibility, primes, and the Fundamental Theorem of Arithmetic',
    demoCount: 4,
  },
  {
    slug: 'euclidean',
    title: 'GCD, LCM & the Euclidean Algorithm',
    shortTitle: 'Euclidean',
    description: 'Master the oldest algorithm in mathematics: computing GCD through repeated division and Bézout\'s identity',
    demoCount: 4,
  },
  {
    slug: 'modular-arithmetic',
    title: 'Modular Arithmetic',
    shortTitle: 'Modular',
    description: 'Enter the world of clock arithmetic: congruences, modular operations, and the Chinese Remainder Theorem',
    demoCount: 5,
  },
  {
    slug: 'multiplicative',
    title: 'Fermat, Euler & Multiplicative Functions',
    shortTitle: 'Fermat/Euler',
    description: 'Discover Fermat\'s Little Theorem, Euler\'s totient function, and the world of multiplicative functions',
    demoCount: 4,
  },
  {
    slug: 'prime-distribution',
    title: 'Prime Distribution & the Prime Counting Function',
    shortTitle: 'Distribution',
    description: 'Explore how primes thin out among integers, the Prime Number Theorem, and the race to count primes',
    demoCount: 4,
  },
  {
    slug: 'zeta-function',
    title: 'The Riemann Zeta Function',
    shortTitle: 'Zeta',
    description: 'Explore the most important function in number theory: from Euler\'s product to the Riemann Hypothesis',
    demoCount: 4,
  },
  {
    slug: 'quadratic-residues',
    title: 'Quadratic Residues & Reciprocity',
    shortTitle: 'Residues',
    description: 'Discover which numbers are perfect squares modulo a prime, and Gauss\'s "Golden Theorem"',
    demoCount: 4,
  },
  {
    slug: 'continued-fractions',
    title: 'Continued Fractions & Pell\'s Equation',
    shortTitle: 'Continued Fractions',
    description: 'Explore the most natural representation of real numbers and solve x² - Dy² = 1',
    demoCount: 4,
  },
];

/**
 * Get page info by slug
 */
export function getNumberTheoryPageInfo(slug: string): NumberTheoryPageInfo | undefined {
  return NUMBER_THEORY_PAGES.find(p => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getNumberTheoryPageIndex(slug: string): number {
  return NUMBER_THEORY_PAGES.findIndex(p => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousNumberTheoryPage(slug: string): NumberTheoryPageInfo | null {
  const index = getNumberTheoryPageIndex(slug);
  return index > 0 ? NUMBER_THEORY_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextNumberTheoryPage(slug: string): NumberTheoryPageInfo | null {
  const index = getNumberTheoryPageIndex(slug);
  return index >= 0 && index < NUMBER_THEORY_PAGES.length - 1
    ? NUMBER_THEORY_PAGES[index + 1]
    : null;
}


/**
 * Get total number of demos across all pages
 */
export function getTotalNumberTheoryDemos(): number {
  return NUMBER_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
