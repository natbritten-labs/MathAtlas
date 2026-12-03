/**
 * Minimal Surfaces & Soap Films Learning Path Configuration
 * Defines the structure and navigation for the Minimal Surfaces educational pages
 */

interface MinimalSurfacesPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const MINIMAL_SURFACES_PAGES: MinimalSurfacesPageInfo[] = [
  {
    slug: 'soap-film-physics',
    title: 'Soap Film Physics',
    shortTitle: 'Soap Films',
    description:
      'Surface tension, energy minimization, and the physics of thin films',
    demoCount: 3,
  },
  {
    slug: 'plateaus-problem',
    title: "Plateau's Problem",
    shortTitle: 'Plateau',
    description:
      'Given a boundary curve, find the minimal surface — interactive wire frame solver',
    demoCount: 3,
  },
  {
    slug: 'soap-bubbles',
    title: 'Soap Bubbles & Constant Mean Curvature',
    shortTitle: 'Bubbles',
    description:
      'Pressure, double bubbles, and the isoperimetric problem',
    demoCount: 3,
  },
  {
    slug: 'triply-periodic',
    title: 'Triply Periodic Minimal Surfaces',
    shortTitle: 'TPMS',
    description:
      'The Gyroid, Schwarz P, and Schwarz D — infinite surfaces repeating in 3 directions',
    demoCount: 4,
  },
  {
    slug: 'weierstrass-representation',
    title: 'The Weierstrass Representation',
    shortTitle: 'Weierstrass',
    description:
      'Building minimal surfaces from complex analysis — the (g, η) construction',
    demoCount: 3,
  },
  {
    slug: 'variational-calculus',
    title: 'Calculus of Variations',
    shortTitle: 'Variations',
    description:
      'The area functional, first variation, and why minimal surfaces are critical points',
    demoCount: 3,
  },
  {
    slug: 'stability-and-topology',
    title: 'Stability & Topology',
    shortTitle: 'Stability',
    description:
      'When minimal surfaces are stable, genus considerations, and the Costa surface',
    demoCount: 3,
  },
];

/**
 * Get page info by slug
 */
export function getMinimalSurfacesPageInfo(
  slug: string
): MinimalSurfacesPageInfo | undefined {
  return MINIMAL_SURFACES_PAGES.find((p) => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getMinimalSurfacesPageIndex(slug: string): number {
  return MINIMAL_SURFACES_PAGES.findIndex((p) => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousMinimalSurfacesPage(
  slug: string
): MinimalSurfacesPageInfo | null {
  const index = getMinimalSurfacesPageIndex(slug);
  return index > 0 ? MINIMAL_SURFACES_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextMinimalSurfacesPage(
  slug: string
): MinimalSurfacesPageInfo | null {
  const index = getMinimalSurfacesPageIndex(slug);
  return index >= 0 && index < MINIMAL_SURFACES_PAGES.length - 1
    ? MINIMAL_SURFACES_PAGES[index + 1]
    : null;
}

/**
 * Get total number of demos across all pages
 */
export function getTotalMinimalSurfacesDemos(): number {
  return MINIMAL_SURFACES_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
