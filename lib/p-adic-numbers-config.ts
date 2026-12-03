/**
 * p-adic Numbers Module Configuration
 */

interface PAdicNumbersPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const P_ADIC_NUMBERS_PAGES: PAdicNumbersPageInfo[] = [
  {
    slug: 'what-are-p-adic-numbers',
    title: 'What Are p-adic Numbers?',
    shortTitle: 'Intro',
    description: 'p-adic expansions, the famous ...1111 = -1 result, and fractal tree visualization of Zₚ',
    demoCount: 3,
  },
  {
    slug: 'p-adic-absolute-value',
    title: 'p-adic Absolute Value',
    shortTitle: 'Valuation',
    description: 'p-adic valuations, distance comparison heatmaps, and the ultrametric inequality',
    demoCount: 3,
  },
  {
    slug: 'ultrametric-space',
    title: 'Ultrametric Space',
    shortTitle: 'Ultrametric',
    description: 'Every point is the center, nested balls, and the p-adic Cantor set fractal',
    demoCount: 3,
  },
  {
    slug: 'p-adic-arithmetic',
    title: 'p-adic Arithmetic',
    shortTitle: 'Arithmetic',
    description: 'Addition with leftward carries, multiplication, and computing inverses digit by digit',
    demoCount: 3,
  },
  {
    slug: 'convergence-in-q-p',
    title: 'Convergence in Qₚ',
    shortTitle: 'Convergence',
    description: 'Series that diverge in R but converge p-adically, partial sum races, and convergence radii',
    demoCount: 3,
  },
  {
    slug: 'hensels-lemma',
    title: "Hensel's Lemma",
    shortTitle: 'Hensel',
    description: "Newton's method in Qₚ, square roots, and building solutions digit by digit",
    demoCount: 3,
  },
  {
    slug: 'the-p-adic-universe',
    title: 'The p-adic Universe',
    shortTitle: 'Universe',
    description: "Ostrowski's theorem, p-adic fractal dynamics, and the local-global principle",
    demoCount: 3,
  },
];

export function getPAdicNumbersPageInfo(slug: string): PAdicNumbersPageInfo | undefined {
  return P_ADIC_NUMBERS_PAGES.find((p) => p.slug === slug);
}

export function getPreviousPAdicNumbersPage(slug: string): PAdicNumbersPageInfo | undefined {
  const index = P_ADIC_NUMBERS_PAGES.findIndex((p) => p.slug === slug);
  if (index > 0) {
    return P_ADIC_NUMBERS_PAGES[index - 1];
  }
  return undefined;
}

export function getNextPAdicNumbersPage(slug: string): PAdicNumbersPageInfo | undefined {
  const index = P_ADIC_NUMBERS_PAGES.findIndex((p) => p.slug === slug);
  if (index >= 0 && index < P_ADIC_NUMBERS_PAGES.length - 1) {
    return P_ADIC_NUMBERS_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalPAdicNumbersDemos(): number {
  return P_ADIC_NUMBERS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
