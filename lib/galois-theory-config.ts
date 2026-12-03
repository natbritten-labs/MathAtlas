interface GaloisTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const GALOIS_THEORY_PAGES: GaloisTheoryPageInfo[] = [
  {
    slug: 'quest-for-formulas',
    title: 'The Quest for Formulas',
    shortTitle: 'Quest',
    description: 'From Babylon to Galois -- the 4000-year quest to solve polynomial equations by radicals',
    demoCount: 3,
  },
  {
    slug: 'fields-and-extensions',
    title: 'Fields & Extensions',
    shortTitle: 'Fields',
    description: 'Building number systems by adjoining roots -- from the rationals to algebraic number fields',
    demoCount: 3,
  },
  {
    slug: 'splitting-fields',
    title: 'Splitting Fields',
    shortTitle: 'Splitting',
    description: 'The smallest field containing all roots of a polynomial -- where symmetry lives',
    demoCount: 3,
  },
  {
    slug: 'galois-group',
    title: 'The Galois Group',
    shortTitle: 'Galois Group',
    description: 'Symmetries that shuffle roots while respecting arithmetic -- the heart of the theory',
    demoCount: 3,
  },
  {
    slug: 'fundamental-theorem',
    title: 'The Fundamental Theorem',
    shortTitle: 'Fundamental Thm',
    description: 'The crown jewel -- a perfect correspondence between subfields and subgroups',
    demoCount: 3,
  },
  {
    slug: 'solvability',
    title: 'Solvability & Radicals',
    shortTitle: 'Solvability',
    description: 'The profound link between extracting roots and group structure -- and why it breaks for quintics',
    demoCount: 3,
  },
  {
    slug: 'constructions-and-cyclotomy',
    title: 'Constructions & Cyclotomy',
    shortTitle: 'Cyclotomy',
    description: 'Ruler-and-compass geometry, roots of unity, and the deep algebra beneath classical problems',
    demoCount: 3,
  },
  {
    slug: 'frontiers',
    title: 'Inverse Galois & Frontiers',
    shortTitle: 'Frontiers',
    description: 'Open questions and modern directions -- from inverse Galois to algebraic number theory',
    demoCount: 3,
  },
];

export function getGaloisTheoryPageInfo(slug: string): GaloisTheoryPageInfo | undefined {
  return GALOIS_THEORY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousGaloisTheoryPage(slug: string): GaloisTheoryPageInfo | undefined {
  const index = GALOIS_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return GALOIS_THEORY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextGaloisTheoryPage(slug: string): GaloisTheoryPageInfo | undefined {
  const index = GALOIS_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < GALOIS_THEORY_PAGES.length - 1) {
    return GALOIS_THEORY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalGaloisTheoryDemos(): number {
  return GALOIS_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
