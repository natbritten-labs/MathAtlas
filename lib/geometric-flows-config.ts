/**
 * Geometric Flows Learning Path Configuration
 * Defines the structure and navigation for the Geometric Flows educational pages
 */

interface GeometricFlowsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const GEOMETRIC_FLOWS_PAGES: GeometricFlowsPageInfo[] = [
  {
    slug: 'heat-equation',
    title: 'The Heat Equation',
    shortTitle: 'Heat',
    description: 'Temperature diffusion on curves and surfaces — the simplest geometric flow',
    demoCount: 3,
  },
  {
    slug: 'curve-shortening-flow',
    title: 'Curve Shortening Flow',
    shortTitle: 'CSF',
    description: 'Watch curves shrink to circles and vanish — the Gage-Hamilton-Grayson theorem',
    demoCount: 3,
  },
  {
    slug: 'mean-curvature-flow',
    title: 'Mean Curvature Flow',
    shortTitle: 'MCF',
    description: 'Surfaces evolving by mean curvature — soap films and singularity formation',
    demoCount: 3,
  },
  {
    slug: 'ricci-flow',
    title: 'Ricci Flow',
    shortTitle: 'Ricci',
    description: "Hamilton's flow that smooths the metric — the engine behind Perelman's proof",
    demoCount: 3,
  },
  {
    slug: 'singularities',
    title: 'Singularities & Surgery',
    shortTitle: 'Surgery',
    description: 'When flows break down — neckpinches, ancient solutions, and surgical repair',
    demoCount: 3,
  },
  {
    slug: 'poincare-conjecture',
    title: 'The Poincaré Conjecture',
    shortTitle: 'Poincaré',
    description: "From Poincaré's question to Perelman's proof — topology through geometry",
    demoCount: 3,
  },
  {
    slug: 'flow-gallery',
    title: 'Gallery of Geometric Flows',
    shortTitle: 'Gallery',
    description: 'Compare flows side by side — Willmore, inverse MCF, and exotic evolutions',
    demoCount: 3,
  },
];

/**
 * Get page info by slug
 */
export function getGeometricFlowsPageInfo(
  slug: string
): GeometricFlowsPageInfo | undefined {
  return GEOMETRIC_FLOWS_PAGES.find((p) => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getGeometricFlowsPageIndex(slug: string): number {
  return GEOMETRIC_FLOWS_PAGES.findIndex((p) => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousGeometricFlowsPage(
  slug: string
): GeometricFlowsPageInfo | null {
  const index = getGeometricFlowsPageIndex(slug);
  return index > 0 ? GEOMETRIC_FLOWS_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextGeometricFlowsPage(
  slug: string
): GeometricFlowsPageInfo | null {
  const index = getGeometricFlowsPageIndex(slug);
  return index >= 0 && index < GEOMETRIC_FLOWS_PAGES.length - 1
    ? GEOMETRIC_FLOWS_PAGES[index + 1]
    : null;
}


/**
 * Get total number of demos across all pages
 */
export function getTotalGeometricFlowsDemos(): number {
  return GEOMETRIC_FLOWS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
