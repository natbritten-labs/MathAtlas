/**
 * Frontier Geometry Module Configuration
 * Defines the structure and navigation for the Frontier Geometry educational pages
 *
 * Shapes from the last few years of research: the unit distance conjecture an
 * AI model disproved, the first convex solid that cannot pass through itself,
 * the largest sofa that turns a corner, needles that turn in no area at all,
 * and a single chair-shaped tile claimed to fill space without ever repeating.
 */

interface FrontierGeometryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const FRONTIER_GEOMETRY_PAGES: FrontierGeometryPageInfo[] = [
  {
    slug: 'unit-distances',
    title: 'The Unit Distance Problem',
    shortTitle: 'Unit Distances',
    description:
      'How many pairs of n points can be exactly 1 apart? Erdős bet on the square grid for eighty years, and in 2026 an AI model found something better',
    demoCount: 3,
  },
  {
    slug: 'the-noperthedron',
    title: 'The Noperthedron',
    shortTitle: 'Noperthedron',
    description:
      'A cube can pass through a hole bored in an identical cube. In 2025 two mathematicians built a 90-vertex solid that cannot',
    demoCount: 3,
  },
  {
    slug: 'the-moving-sofa',
    title: 'The Moving Sofa',
    shortTitle: 'Moving Sofa',
    description:
      'The largest shape that turns a corner in a unit-wide hallway: Gerver guessed it in 1992, and Jineon Baek proved him right in 2024',
    demoCount: 3,
  },
  {
    slug: 'turning-a-needle',
    title: 'Turning a Needle',
    shortTitle: 'Kakeya Needles',
    description:
      'A needle can turn around in as little area as you like, yet in 3D the set it sweeps can never be thin — proved by Hong Wang and Joshua Zahl in 2025',
    demoCount: 3,
  },
  {
    slug: 'the-aperiodic-chair',
    title: 'A Chair That Never Repeats',
    shortTitle: '3D Monotile',
    description:
      'Seven cubes in the shape of a chair, a pyramid on every face, and a 2026 claim of the first single tile that forces space-filling without repetition',
    demoCount: 2,
  },
];

export function getFrontierGeometryPageInfo(slug: string): FrontierGeometryPageInfo | undefined {
  return FRONTIER_GEOMETRY_PAGES.find((p) => p.slug === slug);
}

function getFrontierGeometryPageIndex(slug: string): number {
  return FRONTIER_GEOMETRY_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousFrontierGeometryPage(slug: string): FrontierGeometryPageInfo | null {
  const index = getFrontierGeometryPageIndex(slug);
  return index > 0 ? FRONTIER_GEOMETRY_PAGES[index - 1] : null;
}

export function getNextFrontierGeometryPage(slug: string): FrontierGeometryPageInfo | null {
  const index = getFrontierGeometryPageIndex(slug);
  return index >= 0 && index < FRONTIER_GEOMETRY_PAGES.length - 1
    ? FRONTIER_GEOMETRY_PAGES[index + 1]
    : null;
}

export function getTotalFrontierGeometryDemos(): number {
  return FRONTIER_GEOMETRY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
