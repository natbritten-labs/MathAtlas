/**
 * Configuration for Hyperbolic Geometry module pages
 */

interface HyperbolicGeometryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const HYPERBOLIC_GEOMETRY_PAGES: HyperbolicGeometryPageInfo[] = [
  {
    slug: 'parallel-postulate',
    title: 'The Parallel Postulate & Non-Euclidean Worlds',
    shortTitle: 'Parallel Postulate',
    description:
      "What happens when Euclid's Fifth Postulate fails — and why it took 2,000 years to find out",
    demoCount: 4,
  },
  {
    slug: 'poincare-disk',
    title: 'The Poincare Disk Model',
    shortTitle: 'Poincare Disk',
    description:
      "An entire infinite plane fit inside a circle — Escher's favorite geometry",
    demoCount: 4,
  },
  {
    slug: 'upper-half-plane',
    title: 'The Upper Half-Plane Model',
    shortTitle: 'Half-Plane',
    description:
      'Hyperbolic geometry where the metric stretches to infinity at the horizon',
    demoCount: 4,
  },
  {
    slug: 'mobius-transformations',
    title: 'Mobius Transformations & Isometries',
    shortTitle: 'Mobius',
    description:
      'The symmetries of hyperbolic space — rotations, translations, and limit rotations',
    demoCount: 4,
  },
  {
    slug: 'hyperbolic-tilings',
    title: 'Hyperbolic Tilings & Tessellations',
    shortTitle: 'Tilings',
    description:
      'GPU-accelerated infinite tilings — regular, semi-regular, and Escher-inspired',
    demoCount: 4,
  },
  {
    slug: 'geodesics-and-distances',
    title: 'Geodesics & Hyperbolic Distances',
    shortTitle: 'Geodesics',
    description:
      'Shortest paths, distance formulas, and the exponential growth of circles',
    demoCount: 4,
  },
  {
    slug: 'hyperboloid-and-klein',
    title: 'The Hyperboloid & Klein Models',
    shortTitle: 'Hyperboloid & Klein',
    description:
      'Hyperbolic geometry in 3D Minkowski space and the projective Klein disk',
    demoCount: 4,
  },
  {
    slug: 'hyperbolic-surfaces',
    title: 'Hyperbolic Surfaces & the Pseudosphere',
    shortTitle: 'Surfaces',
    description:
      'Physical surfaces with constant negative curvature — from tractrix to crochet',
    demoCount: 4,
  },
  {
    slug: 'hyperbolic-groups',
    title: 'Hyperbolic Groups & Symmetry',
    shortTitle: 'Groups',
    description:
      'Triangle groups, Fuchsian groups, and the wild symmetries of hyperbolic space',
    demoCount: 4,
  },
  {
    slug: 'applications',
    title: 'Applications of Hyperbolic Geometry',
    shortTitle: 'Applications',
    description:
      'From networks to nature — hyperbolic geometry in the real world',
    demoCount: 4,
  },
];

export function getHyperbolicGeometryPageInfo(
  slug: string
): HyperbolicGeometryPageInfo | undefined {
  return HYPERBOLIC_GEOMETRY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousHyperbolicGeometryPage(
  slug: string
): HyperbolicGeometryPageInfo | undefined {
  const index = HYPERBOLIC_GEOMETRY_PAGES.findIndex(
    (page) => page.slug === slug
  );
  if (index > 0) {
    return HYPERBOLIC_GEOMETRY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextHyperbolicGeometryPage(
  slug: string
): HyperbolicGeometryPageInfo | undefined {
  const index = HYPERBOLIC_GEOMETRY_PAGES.findIndex(
    (page) => page.slug === slug
  );
  if (index >= 0 && index < HYPERBOLIC_GEOMETRY_PAGES.length - 1) {
    return HYPERBOLIC_GEOMETRY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalHyperbolicGeometryDemos(): number {
  return HYPERBOLIC_GEOMETRY_PAGES.reduce(
    (sum, page) => sum + page.demoCount,
    0
  );
}
