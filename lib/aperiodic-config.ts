/**
 * Configuration for Aperiodic Tilings module pages
 */

interface AperiodicPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const APERIODIC_PAGES: AperiodicPageInfo[] = [
  {
    slug: 'tiling-the-plane',
    title: 'Tiling the Plane',
    shortTitle: 'Tiling',
    description: 'Cover the plane with copies of one shape, and try to make it repeat',
    demoCount: 4,
  },
  {
    slug: 'substitution',
    title: 'Substitution',
    shortTitle: 'Substitution',
    description: 'Cut every tile into smaller copies, inflate, and repeat forever',
    demoCount: 4,
  },
  {
    slug: 'matching-rules',
    title: 'Matching Rules',
    shortTitle: 'Matching Rules',
    description: 'Decorate the edges so the only tilings left are the ones that never repeat',
    demoCount: 4,
  },
  {
    slug: 'penrose',
    title: 'Penrose Tilings',
    shortTitle: 'Penrose',
    description: 'Two tiles, fivefold symmetry, and the golden ratio hiding in the counts',
    demoCount: 4,
  },
  {
    slug: 'cut-and-project',
    title: 'Slicing Higher Dimensions',
    shortTitle: 'Cut and Project',
    description: 'Take an irrational slice through a lattice and a quasicrystal falls out',
    demoCount: 4,
  },
  {
    slug: 'einstein-problem',
    title: 'The Einstein Problem',
    shortTitle: 'The Problem',
    description: 'Sixty years of shrinking the record: 20,426 tiles, then 104, then 6, then 2',
    demoCount: 4,
  },
  {
    slug: 'the-hat',
    title: 'The Hat',
    shortTitle: 'The Hat',
    description: 'One shape, thirteen sides, found by an amateur with scissors in 2022',
    demoCount: 5,
  },
  {
    slug: 'why-it-works',
    title: 'Why It Never Repeats',
    shortTitle: 'Why It Works',
    description: 'Four clusters, one substitution, and an inflation factor that cannot be rational',
    demoCount: 4,
  },
  {
    slug: 'the-spectre',
    title: 'The Spectre',
    shortTitle: 'The Spectre',
    description: 'The hat needs its mirror image. Months later, a tile that does not',
    demoCount: 4,
  },
  {
    slug: 'the-family',
    title: 'A Continuum of Tiles',
    shortTitle: 'The Family',
    description: 'The hat is one point on a continuous path, and almost every point works',
    demoCount: 4,
  },
];

export function getAperiodicPageInfo(slug: string): AperiodicPageInfo | undefined {
  return APERIODIC_PAGES.find((page) => page.slug === slug);
}

export function getPreviousAperiodicPage(slug: string): AperiodicPageInfo | undefined {
  const index = APERIODIC_PAGES.findIndex((page) => page.slug === slug);
  return index > 0 ? APERIODIC_PAGES[index - 1] : undefined;
}

export function getNextAperiodicPage(slug: string): AperiodicPageInfo | undefined {
  const index = APERIODIC_PAGES.findIndex((page) => page.slug === slug);
  return index >= 0 && index < APERIODIC_PAGES.length - 1
    ? APERIODIC_PAGES[index + 1]
    : undefined;
}

export function getTotalAperiodicDemos(): number {
  return APERIODIC_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
