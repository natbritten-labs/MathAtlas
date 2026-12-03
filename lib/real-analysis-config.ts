/**
 * Real Analysis Learning Path Configuration
 * Defines the structure and navigation for the real analysis educational pages
 */

interface RealAnalysisPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const REAL_ANALYSIS_PAGES: RealAnalysisPageInfo[] = [
  {
    slug: 'foundations',
    title: 'Foundations of Real Numbers',
    shortTitle: 'Foundations',
    description: 'Understand the rigorous construction of real numbers and their fundamental properties',
    demoCount: 5,
  },
  {
    slug: 'sequences',
    title: 'Sequences & Limits',
    shortTitle: 'Sequences',
    description: 'Explore convergence, divergence, and the precise epsilon-N definition of limits',
    demoCount: 5,
  },
  {
    slug: 'series',
    title: 'Infinite Series',
    shortTitle: 'Series',
    description: 'Master convergence tests and understand when infinite sums make sense',
    demoCount: 5,
  },
  {
    slug: 'continuity',
    title: 'Continuity',
    shortTitle: 'Continuity',
    description: 'Discover the epsilon-delta definition and properties of continuous functions',
    demoCount: 5,
  },
  {
    slug: 'differentiation',
    title: 'Differentiation',
    shortTitle: 'Differentiation',
    description: 'Explore derivatives through limits and understand the Mean Value Theorem',
    demoCount: 5,
  },
  {
    slug: 'integration',
    title: 'Riemann Integration',
    shortTitle: 'Integration',
    description: 'Build integrals from first principles using partitions and Riemann sums',
    demoCount: 5,
  },
  {
    slug: 'function-sequences',
    title: 'Sequences of Functions',
    shortTitle: 'Function Sequences',
    description: 'Understand pointwise vs uniform convergence and their implications',
    demoCount: 5,
  },
];

/**
 * Get page info by slug
 */
export function getRealAnalysisPageInfo(slug: string): RealAnalysisPageInfo | undefined {
  return REAL_ANALYSIS_PAGES.find(p => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousRealAnalysisPage(slug: string): RealAnalysisPageInfo | null {
  const index = REAL_ANALYSIS_PAGES.findIndex(p => p.slug === slug);
  return index > 0 ? REAL_ANALYSIS_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextRealAnalysisPage(slug: string): RealAnalysisPageInfo | null {
  const index = REAL_ANALYSIS_PAGES.findIndex(p => p.slug === slug);
  return index >= 0 && index < REAL_ANALYSIS_PAGES.length - 1
    ? REAL_ANALYSIS_PAGES[index + 1]
    : null;
}

/**
 * Get total number of interactive demos across all pages
 */
export function getTotalRealAnalysisDemos(): number {
  return REAL_ANALYSIS_PAGES.reduce((sum, p) => sum + p.demoCount, 0);
}
