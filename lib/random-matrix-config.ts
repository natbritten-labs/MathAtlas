/**
 * Configuration for Random Matrix Theory module pages
 */

interface RandomMatrixPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const RANDOM_MATRIX_PAGES: RandomMatrixPageInfo[] = [
  {
    slug: 'spectrum',
    title: 'The Spectrum of a Random Matrix',
    shortTitle: 'The Spectrum',
    description: 'Fill a matrix with noise and its eigenvalues arrange themselves into a semicircle',
    demoCount: 4,
  },
  {
    slug: 'repulsion',
    title: 'Repulsion',
    shortTitle: 'Repulsion',
    description: 'Eigenvalues refuse to sit close together, and random points have no such manners',
    demoCount: 4,
  },
  {
    slug: 'threefold-way',
    title: "Dyson's Threefold Way",
    shortTitle: 'Threefold Way',
    description: 'Three symmetry classes, three exponents, and nothing else in between',
    demoCount: 4,
  },
  {
    slug: 'wigners-nuclei',
    title: "Wigner's Nuclei",
    shortTitle: "Wigner's Nuclei",
    description: 'Too complicated to solve, so he replaced the physics with dice — and it worked',
    demoCount: 4,
  },
  {
    slug: 'tracy-widom',
    title: 'The Edge',
    shortTitle: 'The Edge',
    description: 'The largest eigenvalue has its own universal law, and it is not a bell curve',
    demoCount: 4,
  },
  {
    slug: 'universality',
    title: 'Universality',
    shortTitle: 'Universality',
    description: 'Change what you put in the matrix and the local statistics do not notice',
    demoCount: 4,
  },
  {
    slug: 'riemannium',
    title: 'Riemannium',
    shortTitle: 'Riemannium',
    description: 'The zeros of the zeta function are spaced like the energy levels of a heavy nucleus',
    demoCount: 4,
  },
  {
    slug: 'beyond-the-semicircle',
    title: 'Beyond the Semicircle',
    shortTitle: 'Other Ensembles',
    description: 'Covariance matrices, the noise floor of PCA, and eigenvalues that fill a disc',
    demoCount: 4,
  },
  {
    slug: 'universality-everywhere',
    title: 'Universality Everywhere',
    shortTitle: 'Everywhere',
    description: 'Shuffle a deck or grow a crystal and the same distribution turns up again',
    demoCount: 4,
  },
  {
    slug: 'unexplained',
    title: 'The Unexplained Coincidence',
    shortTitle: 'Unexplained',
    description: 'Fifty years on, nobody can say why prime numbers and nuclei share a law',
    demoCount: 4,
  },
];

export function getRandomMatrixPageInfo(slug: string): RandomMatrixPageInfo | undefined {
  return RANDOM_MATRIX_PAGES.find((page) => page.slug === slug);
}

export function getPreviousRandomMatrixPage(slug: string): RandomMatrixPageInfo | undefined {
  const index = RANDOM_MATRIX_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return RANDOM_MATRIX_PAGES[index - 1];
  }
  return undefined;
}

export function getNextRandomMatrixPage(slug: string): RandomMatrixPageInfo | undefined {
  const index = RANDOM_MATRIX_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < RANDOM_MATRIX_PAGES.length - 1) {
    return RANDOM_MATRIX_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalRandomMatrixDemos(): number {
  return RANDOM_MATRIX_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
