/**
 * Model Theory Module Configuration
 */

interface ModelTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const MODEL_THEORY_PAGES: ModelTheoryPageInfo[] = [
  {
    slug: 'structures-and-languages',
    title: 'Structures and Languages',
    shortTitle: 'Structures',
    description: 'First-order languages, signatures, and how we build mathematical worlds',
    demoCount: 3,
  },
  {
    slug: 'satisfaction-and-truth',
    title: 'Satisfaction and Truth',
    shortTitle: 'Truth',
    description: "Tarski's definition — how formulas come alive in structures",
    demoCount: 3,
  },
  {
    slug: 'the-compactness-theorem',
    title: 'The Compactness Theorem',
    shortTitle: 'Compactness',
    description: 'Finite witnesses, infinite consequences',
    demoCount: 3,
  },
  {
    slug: 'lowenheim-skolem-theorems',
    title: 'Löwenheim-Skolem Theorems',
    shortTitle: 'L-S',
    description: 'Models come in every infinite size',
    demoCount: 3,
  },
  {
    slug: 'types-and-type-spaces',
    title: 'Types and Type Spaces',
    shortTitle: 'Types',
    description: 'What an element can be — the DNA of model theory',
    demoCount: 3,
  },
  {
    slug: 'quantifier-elimination',
    title: 'Quantifier Elimination',
    shortTitle: 'QE',
    description: 'When less is more — simplifying the logical landscape',
    demoCount: 3,
  },
  {
    slug: 'ultraproducts-and-los-theorem',
    title: "Ultraproducts and Łoś's Theorem",
    shortTitle: 'Ultraproducts',
    description: 'Building new worlds from old ones',
    demoCount: 3,
  },
];

export function getModelTheoryPageInfo(slug: string): ModelTheoryPageInfo | undefined {
  return MODEL_THEORY_PAGES.find((p) => p.slug === slug);
}

export function getPreviousModelTheoryPage(slug: string): ModelTheoryPageInfo | undefined {
  const index = MODEL_THEORY_PAGES.findIndex((p) => p.slug === slug);
  if (index > 0) {
    return MODEL_THEORY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextModelTheoryPage(slug: string): ModelTheoryPageInfo | undefined {
  const index = MODEL_THEORY_PAGES.findIndex((p) => p.slug === slug);
  if (index >= 0 && index < MODEL_THEORY_PAGES.length - 1) {
    return MODEL_THEORY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalModelTheoryDemos(): number {
  return MODEL_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
