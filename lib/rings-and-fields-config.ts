interface RingsAndFieldsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const RINGS_AND_FIELDS_PAGES: RingsAndFieldsPageInfo[] = [
  {
    slug: 'ring-fundamentals',
    title: 'Ring Fundamentals',
    shortTitle: 'Rings',
    description: 'Ring axioms, commutativity, zero divisors, and key examples',
    demoCount: 3,
  },
  {
    slug: 'ideals',
    title: 'Ideals',
    shortTitle: 'Ideals',
    description: 'Principal, prime, and maximal ideals with lattice diagrams',
    demoCount: 3,
  },
  {
    slug: 'quotient-rings',
    title: 'Quotient Rings',
    shortTitle: 'Quotients',
    description: 'Coset construction, polynomial quotients, and the CRT',
    demoCount: 3,
  },
  {
    slug: 'polynomial-rings',
    title: 'Polynomial Rings',
    shortTitle: 'Polynomials',
    description: 'Division algorithm, GCD, and irreducibility testing',
    demoCount: 3,
  },
  {
    slug: 'finite-fields',
    title: 'Finite Fields',
    shortTitle: 'Finite Fields',
    description: 'GF(p), GF(p^n) construction, and the Frobenius map',
    demoCount: 3,
  },
  {
    slug: 'unique-factorization',
    title: 'Unique Factorization',
    shortTitle: 'UFDs',
    description: 'Gaussian integers, factorization failure, and norms',
    demoCount: 3,
  },
  {
    slug: 'homomorphisms',
    title: 'Ring Homomorphisms',
    shortTitle: 'Homomorphisms',
    description: 'Kernels, images, and the First Isomorphism Theorem',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Applications',
    shortTitle: 'Applications',
    description: 'Reed-Solomon codes, RSA cryptography, and algebraic curves',
    demoCount: 3,
  },
];

export function getRingsAndFieldsPageInfo(slug: string): RingsAndFieldsPageInfo | undefined {
  return RINGS_AND_FIELDS_PAGES.find((page) => page.slug === slug);
}

export function getPreviousRingsAndFieldsPage(slug: string): RingsAndFieldsPageInfo | undefined {
  const index = RINGS_AND_FIELDS_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return RINGS_AND_FIELDS_PAGES[index - 1];
  }
  return undefined;
}

export function getNextRingsAndFieldsPage(slug: string): RingsAndFieldsPageInfo | undefined {
  const index = RINGS_AND_FIELDS_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < RINGS_AND_FIELDS_PAGES.length - 1) {
    return RINGS_AND_FIELDS_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalRingsAndFieldsDemos(): number {
  return RINGS_AND_FIELDS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
