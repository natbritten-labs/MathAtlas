interface GaloisTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const GALOIS_THEORY_PAGES: GaloisTheoryPageInfo[] = [
  {
    slug: 'quest-for-formulas',
    title: 'The Quest for Formulas',
    shortTitle: 'Quest',
    description: 'Drag the roots and let the old formulas race to find them again. Then complete a cube, and meet Galois in Paris',
    demoCount: 3,
  },
  {
    slug: 'symmetry-hidden-in-coefficients',
    title: 'Symmetry Hidden in the Coefficients',
    shortTitle: 'Hidden Symmetry',
    description: 'Shuffle the roots and the coefficients stay put. Count how many values an expression takes, and walk along the edge where roots meet',
    demoCount: 3,
  },
  {
    slug: 'solving-the-cubic-and-quartic',
    title: 'Solving the Cubic and the Quartic',
    shortTitle: 'Cubic & Quartic',
    description: 'Turn the roots, take averages, and watch the formulas for degree three and four fall out of symmetry',
    demoCount: 3,
  },
  {
    slug: 'swapping-the-roots',
    title: 'Swapping the Roots',
    shortTitle: 'Swapping Roots',
    description: 'Lead a coefficient round a loop and the roots trade places. Record your loops, combine them, and plait the roots into a braid',
    demoCount: 3,
  },
  {
    slug: 'fields-and-extensions',
    title: 'Fields and Extensions',
    shortTitle: 'Fields',
    description: 'Adjoin a root and get a whole new system of numbers, with exact arithmetic that you can type into',
    demoCount: 3,
  },
  {
    slug: 'towers-of-fields',
    title: 'Towers of Fields',
    shortTitle: 'Towers',
    description: 'Stack one extension on another, find a single number that holds them all, and untangle roots inside roots',
    demoCount: 3,
  },
  {
    slug: 'splitting-fields',
    title: 'Splitting Fields',
    shortTitle: 'Splitting Fields',
    description: 'Break a polynomial into its last pieces, and see why one root sometimes brings all the others along',
    demoCount: 3,
  },
  {
    slug: 'galois-group',
    title: 'The Galois Group',
    shortTitle: 'Galois Group',
    description: 'Move the numbers of a field without breaking a single sum or product, and find every way to do it',
    demoCount: 3,
  },
  {
    slug: 'fundamental-theorem',
    title: 'The Fundamental Theorem',
    shortTitle: 'Fundamental Theorem',
    description: 'Two lattices side by side, one of groups and one of fields. Touch either and the other answers, upside down',
    demoCount: 3,
  },
  {
    slug: 'solvability',
    title: 'Solvability and Radicals',
    shortTitle: 'Solvability',
    description: 'Each root sign you take peels a layer off the group. Peel the quartic, and write a quintic in fifth roots',
    demoCount: 3,
  },
  {
    slug: 'no-formula-for-the-quintic',
    title: 'No Formula for the Quintic',
    shortTitle: 'No Quintic Formula',
    description: 'Invent any formula you like and watch a loop catch it. Then see one equation that no roots can solve',
    demoCount: 3,
  },
  {
    slug: 'finding-the-group',
    title: 'Finding the Group',
    shortTitle: 'Finding the Group',
    description: 'Type an equation and get its Galois group with a proof, or hunt it down with prime numbers',
    demoCount: 3,
  },
  {
    slug: 'finite-fields-that-turn',
    title: 'Finite Fields That Turn',
    shortTitle: 'Finite Fields',
    description: 'In a finite field one map does everything: take the p-th power, and the whole field turns like a wheel',
    demoCount: 3,
  },
  {
    slug: 'constructions-and-cyclotomy',
    title: 'Constructions and Cyclotomy',
    shortTitle: 'Cyclotomy',
    description: 'Which regular polygons can ruler and compasses draw? The answer hides in the ways to turn a star',
    demoCount: 3,
  },
  {
    slug: 'the-seventeen-gon',
    title: 'The Seventeen-Gon',
    shortTitle: 'The 17-Gon',
    description: 'Halve sixteen roots of one again and again, as Gauss did, then draw the polygon and fold the one that he could not draw',
    demoCount: 3,
  },
  {
    slug: 'the-quintic-solved-anyway',
    title: 'The Quintic, Solved Anyway',
    shortTitle: 'Quintic Solved',
    description: 'Turn an icosahedron to swap five roots, and solve every quintic with one new function',
    demoCount: 3,
  },
  {
    slug: 'frontiers',
    title: 'Inverse Galois and Frontiers',
    shortTitle: 'Frontiers',
    description: 'Which groups are Galois groups? Grow a tree and find its equation, and turn an endless tower of roots',
    demoCount: 3,
  },
];

export function getGaloisTheoryPageInfo(slug: string): GaloisTheoryPageInfo | undefined {
  return GALOIS_THEORY_PAGES.find((page) => page.slug === slug);
}

export function getPreviousGaloisTheoryPage(slug: string): GaloisTheoryPageInfo | undefined {
  const index = GALOIS_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return GALOIS_THEORY_PAGES[index - 1];
  }
  return undefined;
}

export function getNextGaloisTheoryPage(slug: string): GaloisTheoryPageInfo | undefined {
  const index = GALOIS_THEORY_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < GALOIS_THEORY_PAGES.length - 1) {
    return GALOIS_THEORY_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalGaloisTheoryDemos(): number {
  return GALOIS_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
