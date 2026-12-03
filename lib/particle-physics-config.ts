/**
 * Particle Physics & Standard Model Learning Path Configuration
 * Defines the structure and navigation for the particle physics educational pages
 */

interface PageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const PARTICLE_PHYSICS_PAGES: PageInfo[] = [
  {
    slug: 'particle-zoo',
    title: 'The Particle Zoo',
    shortTitle: 'Particle Zoo',
    description: 'Meet all 17 fundamental particles of the Standard Model in an interactive 3D gallery',
    demoCount: 4,
  },
  {
    slug: 'feynman-diagrams',
    title: 'Feynman Diagrams',
    shortTitle: 'Feynman',
    description: 'Build and animate Feynman diagrams with a drag-and-drop editor',
    demoCount: 4,
  },
  {
    slug: 'forces-and-interactions',
    title: 'Forces & Interactions',
    shortTitle: 'Forces',
    description: 'Compare the four fundamental forces and see how carriers mediate interactions',
    demoCount: 4,
  },
  {
    slug: 'symmetry-breaking',
    title: 'Symmetry Breaking & the Higgs',
    shortTitle: 'Higgs',
    description: 'Explore the Mexican hat potential and how particles acquire mass',
    demoCount: 4,
  },
  {
    slug: 'qed',
    title: 'Quantum Electrodynamics',
    shortTitle: 'QED',
    description: 'Virtual photon exchange, running coupling, and loop diagrams',
    demoCount: 4,
  },
  {
    slug: 'qcd',
    title: 'Quantum Chromodynamics',
    shortTitle: 'QCD',
    description: 'RGB color charge, gluon exchange, confinement, and asymptotic freedom',
    demoCount: 5,
  },
  {
    slug: 'weak-force',
    title: 'The Weak Force & Flavor Changing',
    shortTitle: 'Weak Force',
    description: 'W/Z boson exchange, the CKM matrix, and neutrino oscillations',
    demoCount: 4,
  },
  {
    slug: 'collider-physics',
    title: 'Collider Physics',
    shortTitle: 'Colliders',
    description: 'GPU-accelerated collision events, detector displays, and resonance hunting',
    demoCount: 4,
  },
  {
    slug: 'conservation-laws',
    title: 'Conservation Laws',
    shortTitle: 'Conservation',
    description: 'Check quantum numbers, solve reaction puzzles, and balance particle equations',
    demoCount: 4,
  },
];

/**
 * Get page info by slug
 */
export function getPageInfo(slug: string): PageInfo | undefined {
  return PARTICLE_PHYSICS_PAGES.find(p => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getPageIndex(slug: string): number {
  return PARTICLE_PHYSICS_PAGES.findIndex(p => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousPage(slug: string): PageInfo | null {
  const index = getPageIndex(slug);
  return index > 0 ? PARTICLE_PHYSICS_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextPage(slug: string): PageInfo | null {
  const index = getPageIndex(slug);
  return index >= 0 && index < PARTICLE_PHYSICS_PAGES.length - 1
    ? PARTICLE_PHYSICS_PAGES[index + 1]
    : null;
}
