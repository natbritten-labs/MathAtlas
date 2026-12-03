/**
 * Complex Analysis Learning Path Configuration
 * Defines the structure and navigation for the Complex Analysis educational pages
 */

interface ComplexPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const COMPLEX_ANALYSIS_PAGES: ComplexPageInfo[] = [
  {
    slug: 'basics',
    title: 'Complex Numbers Basics',
    shortTitle: 'Basics',
    description: 'Master complex arithmetic, polar form, and the geometry of the complex plane',
    demoCount: 4,
  },
  {
    slug: 'functions',
    title: 'Complex Functions',
    shortTitle: 'Functions',
    description: 'Explore elementary complex functions with stunning domain coloring visualizations',
    demoCount: 4,
  },
  {
    slug: 'analytic',
    title: 'Analytic Functions',
    shortTitle: 'Analytic',
    description: 'Discover complex differentiability and the Cauchy-Riemann equations',
    demoCount: 3,
  },
  {
    slug: 'contour',
    title: 'Contour Integration',
    shortTitle: 'Contour',
    description: 'Draw paths and integrate along them - Cauchy\'s theorems come alive',
    demoCount: 4,
  },
  {
    slug: 'series',
    title: 'Series & Singularities',
    shortTitle: 'Series',
    description: 'Taylor series, Laurent series, and the classification of singularities',
    demoCount: 4,
  },
  {
    slug: 'residues',
    title: 'The Residue Theorem',
    shortTitle: 'Residues',
    description: 'The most powerful computational tool - solve real integrals via complex methods',
    demoCount: 3,
  },
  {
    slug: 'conformal',
    title: 'Conformal Mappings',
    shortTitle: 'Conformal',
    description: 'Beautiful angle-preserving transformations and the Joukowsky airfoil',
    demoCount: 4,
  },
  {
    slug: 'applications',
    title: 'Real-World Applications',
    shortTitle: 'Applications',
    description: 'Fluid dynamics, electrostatics, signal processing, and quantum mechanics',
    demoCount: 3,
  },
];

/**
 * Get page info by slug
 */
export function getComplexPageInfo(slug: string): ComplexPageInfo | undefined {
  return COMPLEX_ANALYSIS_PAGES.find(p => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getComplexPageIndex(slug: string): number {
  return COMPLEX_ANALYSIS_PAGES.findIndex(p => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousComplexPage(slug: string): ComplexPageInfo | null {
  const index = getComplexPageIndex(slug);
  return index > 0 ? COMPLEX_ANALYSIS_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextComplexPage(slug: string): ComplexPageInfo | null {
  const index = getComplexPageIndex(slug);
  return index >= 0 && index < COMPLEX_ANALYSIS_PAGES.length - 1
    ? COMPLEX_ANALYSIS_PAGES[index + 1]
    : null;
}


/**
 * Get total number of demos across all pages
 */
export function getTotalComplexDemos(): number {
  return COMPLEX_ANALYSIS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
