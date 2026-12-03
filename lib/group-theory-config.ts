/**
 * Visual Group Theory Module Configuration
 * 8 lessons following the Visual Group Theory (Nathan Carter) approach
 */

interface GroupTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const GROUP_THEORY_PAGES: GroupTheoryPageInfo[] = [
  {
    slug: 'symmetry-and-shape',
    title: 'Symmetry & Shape',
    shortTitle: 'Symmetry',
    description: 'The visual entry point -- discover groups through the symmetries of polygons',
    demoCount: 3,
  },
  {
    slug: 'what-makes-a-group',
    title: 'What Makes a Group',
    shortTitle: 'Axioms',
    description: 'Formalize the four axioms visually using symmetry shapes',
    demoCount: 3,
  },
  {
    slug: 'cayley-diagrams',
    title: 'Cayley Diagrams',
    shortTitle: 'Cayley',
    description: 'Build stunning diagrams that reveal a group\'s entire structure at a glance',
    demoCount: 3,
  },
  {
    slug: 'multiplication-tables',
    title: 'Multiplication Tables',
    shortTitle: 'Tables',
    description: 'Color-coded Cayley tables that expose patterns, symmetry, and subgroup structure',
    demoCount: 3,
  },
  {
    slug: 'remarkable-tables',
    title: 'Remarkable Tables',
    shortTitle: 'Remarkable',
    description: 'Stunning Cayley tables from Q8, all order-8 groups, and larger groups like A4 and D5',
    demoCount: 3,
  },
  {
    slug: 'subgroups-and-cosets',
    title: 'Subgroups & Cosets',
    shortTitle: 'Subgroups',
    description: 'Find substructures within groups and partition elements into equal-size cosets',
    demoCount: 3,
  },
  {
    slug: 'products-and-quotients',
    title: 'Products & Quotients',
    shortTitle: 'Quotients',
    description: 'Build new groups from old ones and watch quotient groups collapse into existence',
    demoCount: 3,
  },
  {
    slug: 'homomorphisms',
    title: 'Homomorphisms',
    shortTitle: 'Morphisms',
    description: 'Structure-preserving maps between groups -- kernels, images, and isomorphisms',
    demoCount: 3,
  },
  {
    slug: 'the-group-zoo',
    title: 'The Group Zoo',
    shortTitle: 'Zoo',
    description: 'A visual atlas of all groups up to order 8 with their diagrams and properties',
    demoCount: 3,
  },
  {
    slug: 'sylow-theorems',
    title: 'Sylow Theorems',
    shortTitle: 'Sylow',
    description: 'The power of prime-power-order subgroups -- existence, counting, and conjugacy',
    demoCount: 3,
  },
];

export function getGroupTheoryPageInfo(slug: string): GroupTheoryPageInfo | undefined {
  return GROUP_THEORY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousGroupTheoryPage(slug: string): GroupTheoryPageInfo | undefined {
  const index = GROUP_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return GROUP_THEORY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextGroupTheoryPage(slug: string): GroupTheoryPageInfo | undefined {
  const index = GROUP_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < GROUP_THEORY_PAGES.length - 1) {
    return GROUP_THEORY_PAGES[index + 1];
  }
  return undefined;
}
