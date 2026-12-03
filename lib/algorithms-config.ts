/**
 * Algorithms Learning Path Configuration
 * Defines the structure and navigation for the Mathematical DSA educational pages
 */

interface AlgorithmsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const ALGORITHMS_PAGES: AlgorithmsPageInfo[] = [
  {
    slug: 'algebraic-foundations',
    title: 'Algebraic Foundations of Data Structures',
    shortTitle: 'Algebra',
    description:
      'Discover the hidden algebraic structures in algorithms: monoids, semigroups, and how they power segment trees and parallel computation',
    demoCount: 4,
  },
  {
    slug: 'tree-combinatorics',
    title: 'Combinatorics of Trees',
    shortTitle: 'Catalan',
    description:
      'Explore Catalan numbers, generating functions, and the surprising connections between binary trees, Dyck paths, and parenthesizations',
    demoCount: 4,
  },
  {
    slug: 'recurrences',
    title: 'Recurrences & Master Theorem',
    shortTitle: 'Recurrences',
    description:
      'Master the analysis of divide-and-conquer algorithms through recursion trees, the Master Theorem, and geometric series',
    demoCount: 5,
  },
  {
    slug: 'information-theory',
    title: 'Information-Theoretic Bounds',
    shortTitle: 'Info Theory',
    description:
      'Understand fundamental limits: decision trees, entropy, and why comparison-based sorting requires Omega(n log n) comparisons',
    demoCount: 4,
  },
  {
    slug: 'probabilistic-structures',
    title: 'Probabilistic Data Structures',
    shortTitle: 'Probabilistic',
    description:
      'Explore skip lists, Bloom filters, and HyperLogLog—structures that trade exactness for remarkable efficiency using probability',
    demoCount: 5,
  },
  {
    slug: 'amortized-analysis',
    title: 'Amortized Analysis',
    shortTitle: 'Amortized',
    description:
      'Learn to analyze sequences of operations using potential functions, proving that expensive operations are rare enough to be efficient',
    demoCount: 4,
  },
  {
    slug: 'union-find',
    title: 'Union-Find & Inverse Ackermann',
    shortTitle: 'Union-Find',
    description:
      'Discover Union-Find with path compression and union by rank, achieving the almost-impossible O(α(n)) bound',
    demoCount: 4,
  },
  {
    slug: 'fft',
    title: 'Fast Fourier Transform',
    shortTitle: 'FFT',
    description:
      'Explore the most important algorithm in signal processing: how roots of unity enable O(n log n) polynomial multiplication',
    demoCount: 5,
  },
  {
    slug: 'advanced-trees',
    title: 'Advanced Tree Structures',
    shortTitle: 'Trees',
    description:
      'Study B-trees for disk optimization, persistent trees for version control, and van Emde Boas trees for integer keys',
    demoCount: 4,
  },
];

/**
 * Get page info by slug
 */
export function getAlgorithmsPageInfo(slug: string): AlgorithmsPageInfo | undefined {
  return ALGORITHMS_PAGES.find((p) => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getAlgorithmsPageIndex(slug: string): number {
  return ALGORITHMS_PAGES.findIndex((p) => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousAlgorithmsPage(slug: string): AlgorithmsPageInfo | null {
  const index = getAlgorithmsPageIndex(slug);
  return index > 0 ? ALGORITHMS_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextAlgorithmsPage(slug: string): AlgorithmsPageInfo | null {
  const index = getAlgorithmsPageIndex(slug);
  return index >= 0 && index < ALGORITHMS_PAGES.length - 1
    ? ALGORITHMS_PAGES[index + 1]
    : null;
}

/**
 * Get total number of demos across all pages
 */
export function getTotalAlgorithmsDemos(): number {
  return ALGORITHMS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
