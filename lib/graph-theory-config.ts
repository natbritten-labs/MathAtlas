/**
 * Graph Theory Learning Path Configuration
 * Defines the structure and navigation for the Graph Theory educational pages
 */

interface GraphTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const GRAPH_THEORY_PAGES: GraphTheoryPageInfo[] = [
  {
    slug: 'foundations',
    title: 'Graph Foundations',
    shortTitle: 'Foundations',
    description: 'What is a graph? Vertices, edges, and basic notation',
    demoCount: 4,
  },
  {
    slug: 'properties',
    title: 'Graph Properties',
    shortTitle: 'Properties',
    description: 'Degree, connectivity, and special graph types',
    demoCount: 4,
  },
  {
    slug: 'trees',
    title: 'Trees & Forests',
    shortTitle: 'Trees',
    description: 'Tree properties, spanning trees, and traversal algorithms',
    demoCount: 4,
  },
  {
    slug: 'paths-cycles',
    title: 'Paths & Cycles',
    shortTitle: 'Paths',
    description: 'Eulerian paths, Hamiltonian cycles, and shortest paths',
    demoCount: 4,
  },
  {
    slug: 'coloring',
    title: 'Graph Coloring',
    shortTitle: 'Coloring',
    description: 'Chromatic number, the four color theorem, and applications',
    demoCount: 4,
  },
  {
    slug: 'planar',
    title: 'Planar Graphs',
    shortTitle: 'Planar',
    description: "Euler's formula, planarity testing, and Kuratowski's theorem",
    demoCount: 4,
  },
  {
    slug: 'flow',
    title: 'Network Flow',
    shortTitle: 'Flow',
    description: 'Max flow, min cut, and the Ford-Fulkerson algorithm',
    demoCount: 4,
  },
  {
    slug: 'spectral',
    title: 'Spectral Graph Theory',
    shortTitle: 'Spectral',
    description: 'Eigenvalues, the Laplacian, and spectral clustering',
    demoCount: 3,
  },
  {
    slug: 'random-networks',
    title: 'Random Graphs & Networks',
    shortTitle: 'Networks',
    description: 'Erdos-Renyi, small-world, and scale-free networks',
    demoCount: 4,
  },
];

/**
 * Get page info by slug
 */
export function getGraphTheoryPageInfo(slug: string): GraphTheoryPageInfo | undefined {
  return GRAPH_THEORY_PAGES.find((p) => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getGraphTheoryPageIndex(slug: string): number {
  return GRAPH_THEORY_PAGES.findIndex((p) => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousGraphTheoryPage(slug: string): GraphTheoryPageInfo | null {
  const index = getGraphTheoryPageIndex(slug);
  return index > 0 ? GRAPH_THEORY_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextGraphTheoryPage(slug: string): GraphTheoryPageInfo | null {
  const index = getGraphTheoryPageIndex(slug);
  return index >= 0 && index < GRAPH_THEORY_PAGES.length - 1
    ? GRAPH_THEORY_PAGES[index + 1]
    : null;
}


/**
 * Get total number of demos across all pages
 */
export function getTotalGraphTheoryDemos(): number {
  return GRAPH_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
