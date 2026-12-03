interface RepresentationTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const REPRESENTATION_THEORY_PAGES: RepresentationTheoryPageInfo[] = [
  {
    slug: 'character-tables',
    title: 'Character Tables',
    shortTitle: 'Characters',
    description: 'Build character tables interactively for small groups',
    demoCount: 3,
  },
  {
    slug: 'irreducible-representations',
    title: 'Irreducible Representations',
    shortTitle: 'Irreducibles',
    description: 'Visualize irreducible representations as symmetry-breaking animations',
    demoCount: 3,
  },
  {
    slug: 'young-tableaux',
    title: 'Young Tableaux',
    shortTitle: 'Tableaux',
    description: 'Symmetric group representations via Young diagrams and tableaux',
    demoCount: 3,
  },
  {
    slug: 'schur-lemma',
    title: "Schur's Lemma",
    shortTitle: 'Schur',
    description: 'The fundamental constraint on maps between irreducible representations',
    demoCount: 3,
  },
  {
    slug: 'group-actions',
    title: 'Group Actions & Orbits',
    shortTitle: 'Orbits',
    description: 'Visualize how groups act on sets, and the orbit-stabilizer theorem',
    demoCount: 3,
  },
  {
    slug: 'tensor-products',
    title: 'Tensor Products',
    shortTitle: 'Tensors',
    description: 'Combine representations and decompose the result',
    demoCount: 3,
  },
  {
    slug: 'decomposition',
    title: 'Representation Decomposition',
    shortTitle: 'Decomposition',
    description: 'Break any representation into irreducible building blocks',
    demoCount: 3,
  },
];

export function getRepresentationTheoryPageInfo(slug: string): RepresentationTheoryPageInfo | undefined {
  return REPRESENTATION_THEORY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousRepresentationTheoryPage(slug: string): RepresentationTheoryPageInfo | undefined {
  const index = REPRESENTATION_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return REPRESENTATION_THEORY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextRepresentationTheoryPage(slug: string): RepresentationTheoryPageInfo | undefined {
  const index = REPRESENTATION_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < REPRESENTATION_THEORY_PAGES.length - 1) {
    return REPRESENTATION_THEORY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalRepresentationTheoryDemos(): number {
  return REPRESENTATION_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
