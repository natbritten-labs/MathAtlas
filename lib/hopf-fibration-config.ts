/**
 * Hopf Fibration Explorer Learning Path Configuration
 * Defines the structure and navigation for the Hopf Fibration educational pages
 */

interface HopfFibrationPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const HOPF_FIBRATION_PAGES: HopfFibrationPageInfo[] = [
  {
    slug: 'fibers-and-circles',
    title: 'Fibers & Great Circles',
    shortTitle: 'Fibers',
    description: 'Understand S¹ fibers over S² and how every point on the 2-sphere corresponds to a circle in 3-space',
    demoCount: 3,
  },
  {
    slug: 'stereographic-projection',
    title: 'Stereographic Projection',
    shortTitle: 'Projection',
    description: 'Map the 3-sphere into 3D space and see how fibers become circles and lines',
    demoCount: 3,
  },
  {
    slug: 'full-fibration',
    title: 'The Full Fibration',
    shortTitle: 'Full View',
    description: 'Visualize dozens of fibers simultaneously, colored by their base point on S²',
    demoCount: 3,
  },
  {
    slug: 'linked-circles',
    title: 'Linking & Topology',
    shortTitle: 'Linking',
    description: 'Discover why every pair of fibers is linked exactly once — a topological invariant',
    demoCount: 3,
  },
  {
    slug: 'interactive-explorer',
    title: 'Interactive Explorer',
    shortTitle: 'Explorer',
    description: 'Click points on S² and watch their fibers appear in real time — build your own fibration',
    demoCount: 3,
  },
];

export function getHopfFibrationPageInfo(slug: string): HopfFibrationPageInfo | undefined {
  return HOPF_FIBRATION_PAGES.find(p => p.slug === slug);
}

function getHopfFibrationPageIndex(slug: string): number {
  return HOPF_FIBRATION_PAGES.findIndex(p => p.slug === slug);
}

export function getPreviousHopfFibrationPage(slug: string): HopfFibrationPageInfo | null {
  const index = getHopfFibrationPageIndex(slug);
  return index > 0 ? HOPF_FIBRATION_PAGES[index - 1] : null;
}

export function getNextHopfFibrationPage(slug: string): HopfFibrationPageInfo | null {
  const index = getHopfFibrationPageIndex(slug);
  return index >= 0 && index < HOPF_FIBRATION_PAGES.length - 1
    ? HOPF_FIBRATION_PAGES[index + 1]
    : null;
}

export function getTotalHopfFibrationDemos(): number {
  return HOPF_FIBRATION_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
