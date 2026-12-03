/**
 * Configuration for General Relativity & Spacetime module pages
 */

interface RelativityPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const RELATIVITY_PAGES: RelativityPageInfo[] = [
  {
    slug: 'speed-of-light',
    title: 'The Speed of Light',
    shortTitle: 'Speed of Light',
    description: 'Why nothing travels faster than light — and what happens when you try',
    demoCount: 4,
  },
  {
    slug: 'lorentz',
    title: 'Lorentz Transformations',
    shortTitle: 'Lorentz',
    description: 'The geometry of boosting between reference frames',
    demoCount: 4,
  },
  {
    slug: 'spacetime-diagrams',
    title: 'Spacetime Diagrams',
    shortTitle: 'Diagrams',
    description: 'Visualizing events, worldlines, and causality in 2D spacetime',
    demoCount: 4,
  },
  {
    slug: 'equivalence-principle',
    title: 'The Equivalence Principle',
    shortTitle: 'Equivalence',
    description: "Why gravity and acceleration are indistinguishable — Einstein's happiest thought",
    demoCount: 4,
  },
  {
    slug: 'curved-spacetime',
    title: 'Curved Spacetime',
    shortTitle: 'Curvature',
    description: 'Mass tells spacetime how to curve — the rubber sheet made rigorous',
    demoCount: 5,
  },
  {
    slug: 'geodesics',
    title: 'Geodesics & Free Fall',
    shortTitle: 'Geodesics',
    description: 'Straight lines in curved spacetime — why planets orbit and apples fall',
    demoCount: 4,
  },
  {
    slug: 'black-holes',
    title: 'Black Holes',
    shortTitle: 'Black Holes',
    description: 'When spacetime curves so much that nothing escapes',
    demoCount: 5,
  },
  {
    slug: 'gravitational-waves',
    title: 'Gravitational Waves',
    shortTitle: 'Grav Waves',
    description: 'Ripples in the fabric of spacetime',
    demoCount: 4,
  },
  {
    slug: 'cosmology',
    title: 'Cosmology',
    shortTitle: 'Cosmology',
    description: 'The shape and fate of the entire universe',
    demoCount: 4,
  },
  {
    slug: 'einstein-equations',
    title: "Einstein's Equations & Applications",
    shortTitle: 'Einstein Eqs',
    description: 'G_μν = 8πT_μν — the most beautiful equation in physics',
    demoCount: 4,
  },
];

export function getRelativityPageInfo(slug: string): RelativityPageInfo | undefined {
  return RELATIVITY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousRelativityPage(slug: string): RelativityPageInfo | undefined {
  const index = RELATIVITY_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return RELATIVITY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextRelativityPage(slug: string): RelativityPageInfo | undefined {
  const index = RELATIVITY_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < RELATIVITY_PAGES.length - 1) {
    return RELATIVITY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalRelativityDemos(): number {
  return RELATIVITY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
