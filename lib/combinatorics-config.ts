interface CombinatoricsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const COMBINATORICS_PAGES: CombinatoricsPageInfo[] = [
  {
    slug: 'counting-principles',
    title: 'Counting Principles',
    shortTitle: 'Counting',
    description: 'Product rule, sum rule, and the pigeonhole principle',
    demoCount: 3,
  },
  {
    slug: 'permutations',
    title: 'Permutations & Derangements',
    shortTitle: 'Permutations',
    description: 'Orderings, cycle decomposition, and fixed-point-free arrangements',
    demoCount: 3,
  },
  {
    slug: 'combinations',
    title: "Combinations & Pascal's Triangle",
    shortTitle: 'Combinations',
    description: 'Binomial coefficients, subsets, and the binomial theorem',
    demoCount: 3,
  },
  {
    slug: 'catalan-numbers',
    title: 'Catalan Numbers',
    shortTitle: 'Catalan',
    description: 'Dyck paths, polygon triangulations, and balanced parentheses',
    demoCount: 3,
  },
  {
    slug: 'partitions',
    title: 'Integer Partitions',
    shortTitle: 'Partitions',
    description: 'Ferrers diagrams, conjugates, and Young tableaux',
    demoCount: 3,
  },
  {
    slug: 'inclusion-exclusion',
    title: 'Inclusion-Exclusion',
    shortTitle: 'Inclusion-Exclusion',
    description: "Venn diagrams, derangements, and Euler's totient function",
    demoCount: 3,
  },
  {
    slug: 'generating-functions',
    title: 'Generating Functions',
    shortTitle: 'Gen. Functions',
    description: 'Polynomial multiplication, Fibonacci, and coin counting',
    demoCount: 3,
  },
  {
    slug: 'identities',
    title: 'Combinatorial Identities',
    shortTitle: 'Identities',
    description: "Vandermonde's identity, hockey stick, and stars and bars",
    demoCount: 3,
  },
];

export function getCombinatoricsPageInfo(slug: string): CombinatoricsPageInfo | undefined {
  return COMBINATORICS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousCombinatoricsPage(slug: string): CombinatoricsPageInfo | undefined {
  const index = COMBINATORICS_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return COMBINATORICS_PAGES[index - 1];
  }
  return undefined;
}

export function getNextCombinatoricsPage(slug: string): CombinatoricsPageInfo | undefined {
  const index = COMBINATORICS_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < COMBINATORICS_PAGES.length - 1) {
    return COMBINATORICS_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalCombinatoricsDemos(): number {
  return COMBINATORICS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
