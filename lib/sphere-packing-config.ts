/**
 * Configuration for Sphere Packing module pages
 */

interface SpherePackingPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const SPHERE_PACKING_PAGES: SpherePackingPageInfo[] = [
  {
    slug: 'packing-problem',
    title: 'The Packing Problem',
    shortTitle: 'The Problem',
    description: 'How much of space can spheres fill? Start flat, with circles on a page',
    demoCount: 4,
  },
  {
    slug: 'keplers-conjecture',
    title: "Kepler's Orange Stack",
    shortTitle: 'Kepler',
    description: 'Stack cannonballs, pour spheres into a box, and watch order beat disorder',
    demoCount: 5,
  },
  {
    slug: 'kissing-numbers',
    title: 'Kissing Numbers',
    shortTitle: 'Kissing',
    description: 'How many spheres can touch one sphere? Newton said twelve, Gregory said thirteen',
    demoCount: 4,
  },
  {
    slug: 'lattices',
    title: 'The Lattice Workshop',
    shortTitle: 'Lattices',
    description: 'Build your own lattice, watch its Voronoi cells, and hunt for the densest one',
    demoCount: 4,
  },
  {
    slug: 'higher-dimensions',
    title: 'Higher Dimensions Are Weird',
    shortTitle: 'Higher Dims',
    description: 'Volume collapses, corners grow spikes, and intuition stops working entirely',
    demoCount: 4,
  },
  {
    slug: 'e8-and-leech',
    title: 'E8 and the Leech Lattice',
    shortTitle: 'E8 & Leech',
    description: 'Two impossibly perfect arrangements in dimensions 8 and 24 — and the proofs that they win',
    demoCount: 5,
  },
  {
    slug: 'codes-and-spheres',
    title: 'Spheres That Carry Messages',
    shortTitle: 'Codes',
    description: 'Every error-correcting code is a sphere packing — and the Golay code builds Leech',
    demoCount: 4,
  },
  {
    slug: 'upper-bounds',
    title: 'The Art of the Upper Bound',
    shortTitle: 'Upper Bounds',
    description: 'Proving no packing can beat a number — with a magic function and its Fourier transform',
    demoCount: 4,
  },
  {
    slug: 'ellipsoid-gambit',
    title: 'The Ellipsoid Gambit',
    shortTitle: 'Ellipsoids',
    description: "Klartag's 2025 breakthrough — a random ellipsoid grows inside a lattice and breaks a 78-year record",
    demoCount: 4,
  },
  {
    slug: 'machine-age',
    title: 'The Machine Age',
    shortTitle: 'Machine Age',
    description: 'An AI moves a bound untouched since 1978 — and what is still wide open',
    demoCount: 4,
  },
];

export function getSpherePackingPageInfo(slug: string): SpherePackingPageInfo | undefined {
  return SPHERE_PACKING_PAGES.find((page) => page.slug === slug);
}

export function getPreviousSpherePackingPage(slug: string): SpherePackingPageInfo | undefined {
  const index = SPHERE_PACKING_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return SPHERE_PACKING_PAGES[index - 1];
  }
  return undefined;
}

export function getNextSpherePackingPage(slug: string): SpherePackingPageInfo | undefined {
  const index = SPHERE_PACKING_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < SPHERE_PACKING_PAGES.length - 1) {
    return SPHERE_PACKING_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalSpherePackingDemos(): number {
  return SPHERE_PACKING_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
