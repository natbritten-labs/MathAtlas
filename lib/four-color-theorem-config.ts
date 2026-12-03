/**
 * Four Color Theorem Module Configuration
 */

interface FourColorTheoremPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const FOUR_COLOR_THEOREM_PAGES: FourColorTheoremPageInfo[] = [
  {
    slug: 'map-coloring-problem',
    title: 'The Map Coloring Problem',
    shortTitle: 'Map Coloring',
    description: 'What is the four color conjecture and why does it matter?',
    demoCount: 3,
  },
  {
    slug: 'graphs-and-maps',
    title: 'From Maps to Graphs',
    shortTitle: 'Graphs & Maps',
    description: 'Dual graphs, planar graphs, and the graph theory reformulation',
    demoCount: 3,
  },
  {
    slug: 'eulers-formula-planarity',
    title: "Euler's Formula & Planarity",
    shortTitle: 'Euler & Planarity',
    description: 'V - E + F = 2, Kuratowski\'s theorem, and why planarity matters',
    demoCount: 3,
  },
  {
    slug: 'kempe-chains',
    title: 'Kempe Chains & Early Proof Attempts',
    shortTitle: 'Kempe Chains',
    description: "Kempe's proof attempt, Heawood's correction, and the five color theorem",
    demoCount: 3,
  },
  {
    slug: 'reducibility-discharging',
    title: 'Reducibility & Discharging',
    shortTitle: 'Reducibility',
    description: 'The two pillars of the proof: reducible configurations and the discharging method',
    demoCount: 3,
  },
  {
    slug: 'computer-assisted-proof',
    title: 'The Computer-Assisted Proof',
    shortTitle: 'Computer Proof',
    description: 'Appel-Haken 1976, the proof controversy, and modern verification',
    demoCount: 3,
  },
  {
    slug: 'extensions-applications',
    title: 'Extensions & Applications',
    shortTitle: 'Applications',
    description: 'Chromatic polynomials, list coloring, and beyond four colors',
    demoCount: 3,
  },
];

export function getFourColorTheoremPageInfo(slug: string): FourColorTheoremPageInfo | undefined {
  return FOUR_COLOR_THEOREM_PAGES.find((p) => p.slug === slug);
}

export function getPreviousFourColorTheoremPage(slug: string): FourColorTheoremPageInfo | undefined {
  const index = FOUR_COLOR_THEOREM_PAGES.findIndex((p) => p.slug === slug);
  if (index > 0) {
    return FOUR_COLOR_THEOREM_PAGES[index - 1];
  }
  return undefined;
}

export function getNextFourColorTheoremPage(slug: string): FourColorTheoremPageInfo | undefined {
  const index = FOUR_COLOR_THEOREM_PAGES.findIndex((p) => p.slug === slug);
  if (index >= 0 && index < FOUR_COLOR_THEOREM_PAGES.length - 1) {
    return FOUR_COLOR_THEOREM_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalFourColorTheoremDemos(): number {
  return FOUR_COLOR_THEOREM_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
