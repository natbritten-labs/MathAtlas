/**
 * Differential Geometry Learning Path Configuration
 * Defines the structure and navigation for the Differential Geometry educational pages
 */

interface DifferentialGeometryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const DIFFERENTIAL_GEOMETRY_PAGES: DifferentialGeometryPageInfo[] = [
  {
    slug: 'curves',
    title: 'Curves & Frenet-Serret Frames',
    shortTitle: 'Curves',
    description: 'Explore space curves, curvature, torsion, and moving frames',
    demoCount: 4,
  },
  {
    slug: 'surfaces',
    title: 'Parametric Surfaces',
    shortTitle: 'Surfaces',
    description: 'Define and explore surfaces through parametrization',
    demoCount: 3,
  },
  {
    slug: 'first-fundamental-form',
    title: 'The First Fundamental Form',
    shortTitle: 'First Form',
    description: 'Measure lengths, angles, and areas on surfaces',
    demoCount: 3,
  },
  {
    slug: 'second-fundamental-form',
    title: 'The Second Fundamental Form',
    shortTitle: 'Second Form',
    description: 'Capture how surfaces curve in space',
    demoCount: 3,
  },
  {
    slug: 'curvatures',
    title: 'Gaussian & Mean Curvature',
    shortTitle: 'Curvatures',
    description: 'The two fundamental curvature measures with stunning color-coded visualizations',
    demoCount: 4,
  },
  {
    slug: 'principal-curvatures',
    title: 'Principal Curvatures & Directions',
    shortTitle: 'Principal',
    description: 'The extremal curvatures and their directions',
    demoCount: 3,
  },
  {
    slug: 'geodesics',
    title: 'Geodesics on Surfaces',
    shortTitle: 'Geodesics',
    description: 'The shortest paths along curved surfaces with animated particle tracing',
    demoCount: 4,
  },
  {
    slug: 'parallel-transport',
    title: 'Parallel Transport & Holonomy',
    shortTitle: 'Transport',
    description: 'Moving vectors along curves and the geometry of loops',
    demoCount: 4,
  },
  {
    slug: 'minimal-surfaces',
    title: 'Minimal Surfaces',
    shortTitle: 'Minimal',
    description: 'Surfaces that minimize area - soap films and beyond',
    demoCount: 3,
  },
  {
    slug: 'theorema-egregium',
    title: 'Theorema Egregium',
    shortTitle: 'Intrinsic',
    description: "Gauss's remarkable theorem about intrinsic curvature",
    demoCount: 3,
  },
];

/**
 * Get page info by slug
 */
export function getDifferentialGeometryPageInfo(
  slug: string
): DifferentialGeometryPageInfo | undefined {
  return DIFFERENTIAL_GEOMETRY_PAGES.find((p) => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getDifferentialGeometryPageIndex(slug: string): number {
  return DIFFERENTIAL_GEOMETRY_PAGES.findIndex((p) => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousDifferentialGeometryPage(
  slug: string
): DifferentialGeometryPageInfo | null {
  const index = getDifferentialGeometryPageIndex(slug);
  return index > 0 ? DIFFERENTIAL_GEOMETRY_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextDifferentialGeometryPage(
  slug: string
): DifferentialGeometryPageInfo | null {
  const index = getDifferentialGeometryPageIndex(slug);
  return index >= 0 && index < DIFFERENTIAL_GEOMETRY_PAGES.length - 1
    ? DIFFERENTIAL_GEOMETRY_PAGES[index + 1]
    : null;
}


/**
 * Get total number of demos across all pages
 */
export function getTotalDifferentialGeometryDemos(): number {
  return DIFFERENTIAL_GEOMETRY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
