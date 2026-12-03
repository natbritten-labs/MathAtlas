/**
 * Measure Theory & Lebesgue Integration Learning Path Configuration
 */

interface MeasureTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const MEASURE_THEORY_PAGES: MeasureTheoryPageInfo[] = [
  {
    slug: 'sigma-algebras',
    title: 'Sigma-Algebras & Measurable Sets',
    shortTitle: 'σ-Algebras',
    description: 'From set systems to σ-algebras, Borel sets, and the structure that makes measurement possible',
    demoCount: 3,
  },
  {
    slug: 'lebesgue-measure',
    title: 'Lebesgue Measure',
    shortTitle: 'Measure',
    description: 'Construct the Lebesgue measure from outer measure via Carathéodory\'s criterion',
    demoCount: 3,
  },
  {
    slug: 'cantor-set',
    title: 'The Cantor Set & Singular Functions',
    shortTitle: 'Cantor',
    description: 'Build the Cantor set, explore its paradoxes, and animate the devil\'s staircase',
    demoCount: 3,
  },
  {
    slug: 'non-measurable-sets',
    title: 'Non-Measurable Sets',
    shortTitle: 'Non-Measurable',
    description: 'Why the Vitali set defeats any translation-invariant measure on the reals',
    demoCount: 3,
  },
  {
    slug: 'measurable-functions',
    title: 'Measurable Functions',
    shortTitle: 'Functions',
    description: 'Simple function approximation, Littlewood\'s three principles, and Lusin\'s theorem',
    demoCount: 3,
  },
  {
    slug: 'lebesgue-integration',
    title: 'Lebesgue Integration',
    shortTitle: 'Integration',
    description: 'Build the integral from simple functions and see why it dominates Riemann\'s approach',
    demoCount: 3,
  },
  {
    slug: 'convergence-theorems',
    title: 'Convergence Theorems',
    shortTitle: 'Convergence',
    description: 'MCT, Fatou\'s lemma, and DCT — the power tools of modern analysis',
    demoCount: 3,
  },
  {
    slug: 'lp-spaces',
    title: 'Lp Spaces',
    shortTitle: 'Lp',
    description: 'Function spaces, norms, completeness, and the Hölder and Minkowski inequalities',
    demoCount: 3,
  },
];

export function getMeasureTheoryPageInfo(slug: string): MeasureTheoryPageInfo | undefined {
  return MEASURE_THEORY_PAGES.find(p => p.slug === slug);
}

function getMeasureTheoryPageIndex(slug: string): number {
  return MEASURE_THEORY_PAGES.findIndex(p => p.slug === slug);
}

export function getPreviousMeasureTheoryPage(slug: string): MeasureTheoryPageInfo | null {
  const index = getMeasureTheoryPageIndex(slug);
  return index > 0 ? MEASURE_THEORY_PAGES[index - 1] : null;
}

export function getNextMeasureTheoryPage(slug: string): MeasureTheoryPageInfo | null {
  const index = getMeasureTheoryPageIndex(slug);
  return index >= 0 && index < MEASURE_THEORY_PAGES.length - 1
    ? MEASURE_THEORY_PAGES[index + 1]
    : null;
}

export function getTotalMeasureTheoryDemos(): number {
  return MEASURE_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
