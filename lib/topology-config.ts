/**
 * Topology & Knot Theory Learning Path Configuration
 * Defines the structure and navigation for the Topology educational pages
 */

interface TopologyPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const TOPOLOGY_PAGES: TopologyPageInfo[] = [
  {
    slug: 'basics',
    title: 'Basic Topology',
    shortTitle: 'Basics',
    description: 'Continuity, homeomorphisms, and the rubber sheet analogy',
    demoCount: 4,
  },
  {
    slug: 'surfaces',
    title: 'Surfaces & Classification',
    shortTitle: 'Surfaces',
    description: 'Genus, orientability, and the Euler characteristic',
    demoCount: 4,
  },
  {
    slug: 'knot-basics',
    title: 'Knot Basics',
    shortTitle: 'Knots',
    description: 'Knots, links, and the fundamental Reidemeister moves',
    demoCount: 4,
  },
  {
    slug: 'basic-invariants',
    title: 'Basic Knot Invariants',
    shortTitle: 'Invariants',
    description: 'Crossing number, tricolorability, and unknotting number',
    demoCount: 4,
  },
  {
    slug: 'polynomial-invariants',
    title: 'Polynomial Invariants',
    shortTitle: 'Polynomials',
    description: 'Jones, Alexander, and HOMFLY-PT polynomials - the computational crown jewels',
    demoCount: 3,
  },
  {
    slug: 'fundamental-group',
    title: 'The Fundamental Group',
    shortTitle: 'π₁',
    description: 'Knot groups and the connection to group theory',
    demoCount: 3,
  },
  {
    slug: 'advanced-topics',
    title: 'Advanced Topics',
    shortTitle: 'Advanced',
    description: 'Seifert surfaces, knot cobordism, and hyperbolic knots',
    demoCount: 4,
  },
  {
    slug: 'applications',
    title: 'Real-World Applications',
    shortTitle: 'Applications',
    description: 'DNA topology, molecular knots, physics, and art',
    demoCount: 4,
  },
];

/**
 * Get page info by slug
 */
export function getTopologyPageInfo(slug: string): TopologyPageInfo | undefined {
  return TOPOLOGY_PAGES.find(p => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getTopologyPageIndex(slug: string): number {
  return TOPOLOGY_PAGES.findIndex(p => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousTopologyPage(slug: string): TopologyPageInfo | null {
  const index = getTopologyPageIndex(slug);
  return index > 0 ? TOPOLOGY_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextTopologyPage(slug: string): TopologyPageInfo | null {
  const index = getTopologyPageIndex(slug);
  return index >= 0 && index < TOPOLOGY_PAGES.length - 1
    ? TOPOLOGY_PAGES[index + 1]
    : null;
}


/**
 * Get total number of demos across all pages
 */
export function getTotalTopologyDemos(): number {
  return TOPOLOGY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
