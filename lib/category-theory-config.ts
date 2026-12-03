/**
 * Category Theory (Visual Intro) Learning Path Configuration
 * Defines the structure and navigation for the Category Theory educational pages
 */

interface CategoryTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const CATEGORY_THEORY_PAGES: CategoryTheoryPageInfo[] = [
  {
    slug: 'objects-morphisms',
    title: 'Objects & Morphisms',
    shortTitle: 'Objects',
    description: 'The atoms of category theory: objects, arrows, and hom-sets',
    demoCount: 4,
  },
  {
    slug: 'composition-identity',
    title: 'Composition & Identity',
    shortTitle: 'Composition',
    description: 'How arrows compose, identity morphisms, and associativity',
    demoCount: 4,
  },
  {
    slug: 'examples',
    title: 'A Zoo of Categories',
    shortTitle: 'Examples',
    description: 'Set, Grp, Top, Vect, and poset categories in action',
    demoCount: 5,
  },
  {
    slug: 'functors',
    title: 'Functors',
    shortTitle: 'Functors',
    description: 'Structure-preserving maps between categories',
    demoCount: 4,
  },
  {
    slug: 'natural-transformations',
    title: 'Natural Transformations',
    shortTitle: 'Nat Trans',
    description: 'Morphisms between functors and the naturality square',
    demoCount: 4,
  },
  {
    slug: 'products-coproducts',
    title: 'Products & Coproducts',
    shortTitle: 'Products',
    description: 'Universal properties, Cartesian products, and disjoint unions',
    demoCount: 4,
  },
  {
    slug: 'limits-colimits',
    title: 'Limits & Colimits',
    shortTitle: 'Limits',
    description: 'Cones, pullbacks, equalizers, and the limit zoo',
    demoCount: 4,
  },
  {
    slug: 'adjunctions',
    title: 'Adjunctions',
    shortTitle: 'Adjunctions',
    description: 'The most important concept: free-forgetful pairs and hom-set bijections',
    demoCount: 4,
  },
  {
    slug: 'yoneda',
    title: 'The Yoneda Lemma',
    shortTitle: 'Yoneda',
    description: 'You are what you relate to: representable functors and presheaves',
    demoCount: 4,
  },
  {
    slug: 'monads-string-diagrams',
    title: 'Monads & String Diagrams',
    shortTitle: 'Monads',
    description: 'Monads from adjunctions and the string diagram calculus',
    demoCount: 4,
  },
];

/**
 * Get page info by slug
 */
export function getCategoryTheoryPageInfo(slug: string): CategoryTheoryPageInfo | undefined {
  return CATEGORY_THEORY_PAGES.find(p => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getCategoryTheoryPageIndex(slug: string): number {
  return CATEGORY_THEORY_PAGES.findIndex(p => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousCategoryTheoryPage(slug: string): CategoryTheoryPageInfo | null {
  const index = getCategoryTheoryPageIndex(slug);
  return index > 0 ? CATEGORY_THEORY_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextCategoryTheoryPage(slug: string): CategoryTheoryPageInfo | null {
  const index = getCategoryTheoryPageIndex(slug);
  return index >= 0 && index < CATEGORY_THEORY_PAGES.length - 1
    ? CATEGORY_THEORY_PAGES[index + 1]
    : null;
}

/**
 * Get total number of demos across all pages
 */
export function getTotalCategoryTheoryDemos(): number {
  return CATEGORY_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
