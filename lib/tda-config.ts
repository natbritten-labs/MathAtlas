/**
 * Topological Data Analysis Module Configuration
 *
 * Defines the page structure and navigation for the TDA learning path.
 * TDA applies algebraic topology to study the "shape" of data through
 * persistent homology, simplicial complexes, and barcodes.
 */

interface TDAPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const TDA_PAGES: TDAPageInfo[] = [
  {
    slug: 'point-clouds-simplicial',
    title: 'Point Clouds & Simplicial Complexes',
    shortTitle: 'Point Clouds',
    description:
      'Build the foundations of TDA: understand point clouds as data representations and simplicial complexes as the building blocks for topological analysis.',
    demoCount: 4,
  },
  {
    slug: 'vietoris-rips',
    title: 'Vietoris-Rips & Čech Complexes',
    shortTitle: 'Rips Complex',
    description:
      'Learn to construct simplicial complexes from point cloud data using the Vietoris-Rips and Čech constructions.',
    demoCount: 4,
  },
  {
    slug: 'homology-basics',
    title: 'Homology Groups',
    shortTitle: 'Homology',
    description:
      'Discover how homology groups count topological features: connected components (H₀), loops (H₁), and voids (H₂).',
    demoCount: 4,
  },
  {
    slug: 'persistent-homology',
    title: 'Persistent Homology',
    shortTitle: 'Persistence',
    description:
      'Track the birth and death of topological features across scales. Learn the matrix reduction algorithm at the heart of TDA.',
    demoCount: 5,
  },
  {
    slug: 'barcodes-diagrams',
    title: 'Barcodes & Persistence Diagrams',
    shortTitle: 'Barcodes',
    description:
      'Master the visual representations of persistence: barcodes, persistence diagrams, and how to interpret them.',
    demoCount: 4,
  },
  {
    slug: 'applications',
    title: 'Applications in Data Science & Biology',
    shortTitle: 'Applications',
    description:
      'See TDA solving real problems: protein structure analysis, single-cell genomics, time series, and network analysis.',
    demoCount: 5,
  },
];

/**
 * Get page info by slug
 */
export function getTDAPageInfo(slug: string): TDAPageInfo | undefined {
  return TDA_PAGES.find((page) => page.slug === slug);
}

/**
 * Get page index in the learning path
 */
function getTDAPageIndex(slug: string): number {
  return TDA_PAGES.findIndex((page) => page.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousTDAPage(slug: string): TDAPageInfo | null {
  const index = getTDAPageIndex(slug);
  if (index <= 0) return null;
  return TDA_PAGES[index - 1];
}

/**
 * Get next page in the learning path
 */
export function getNextTDAPage(slug: string): TDAPageInfo | null {
  const index = getTDAPageIndex(slug);
  if (index === -1 || index >= TDA_PAGES.length - 1) return null;
  return TDA_PAGES[index + 1];
}

/**
 * Get total number of demos across all pages
 */
export function getTotalTDADemos(): number {
  return TDA_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
