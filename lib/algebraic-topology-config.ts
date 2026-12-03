/**
 * Algebraic Topology Learning Path Configuration
 * Defines the structure and navigation for the Algebraic Topology educational pages
 */

interface AlgebraicTopologyPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const ALGEBRAIC_TOPOLOGY_PAGES: AlgebraicTopologyPageInfo[] = [
  {
    slug: 'building-spaces',
    title: 'Building Spaces',
    shortTitle: 'Spaces',
    description: 'Simplicial complexes, CW complexes, and the Euler characteristic',
    demoCount: 3,
  },
  {
    slug: 'chain-complexes',
    title: 'The Boundary Operator',
    shortTitle: 'Boundary',
    description: 'Chain complexes, boundary maps, and the key identity ∂² = 0',
    demoCount: 3,
  },
  {
    slug: 'homology',
    title: 'Homology',
    shortTitle: 'Homology',
    description: 'Detecting holes algebraically — cycles modulo boundaries',
    demoCount: 3,
  },
  {
    slug: 'cohomology',
    title: 'Cohomology & Cup Products',
    shortTitle: 'Cohomology',
    description: 'Dual invariants, the cup product, and cohomology rings',
    demoCount: 3,
  },
  {
    slug: 'covering-spaces',
    title: 'Covering Spaces',
    shortTitle: 'Coverings',
    description: 'Unwrapping spaces, path lifting, and the Galois correspondence',
    demoCount: 3,
  },
  {
    slug: 'higher-homotopy',
    title: 'Higher Homotopy',
    shortTitle: 'Homotopy',
    description: 'Higher homotopy groups, the Hopf fibration, and exact sequences',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Applications',
    shortTitle: 'Applications',
    description: 'Persistent homology, topological data analysis, and the grand timeline',
    demoCount: 3,
  },
];

/**
 * Get page info by slug
 */
export function getAlgebraicTopologyPageInfo(slug: string): AlgebraicTopologyPageInfo | undefined {
  return ALGEBRAIC_TOPOLOGY_PAGES.find(p => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getAlgebraicTopologyPageIndex(slug: string): number {
  return ALGEBRAIC_TOPOLOGY_PAGES.findIndex(p => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousAlgebraicTopologyPage(slug: string): AlgebraicTopologyPageInfo | null {
  const index = getAlgebraicTopologyPageIndex(slug);
  return index > 0 ? ALGEBRAIC_TOPOLOGY_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextAlgebraicTopologyPage(slug: string): AlgebraicTopologyPageInfo | null {
  const index = getAlgebraicTopologyPageIndex(slug);
  return index >= 0 && index < ALGEBRAIC_TOPOLOGY_PAGES.length - 1
    ? ALGEBRAIC_TOPOLOGY_PAGES[index + 1]
    : null;
}

/**
 * Get total number of demos across all pages
 */
export function getTotalAlgebraicTopologyDemos(): number {
  return ALGEBRAIC_TOPOLOGY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
