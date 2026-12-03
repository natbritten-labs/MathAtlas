/**
 * Linear Algebra Module Configuration
 * Defines the structure and navigation for the Linear Algebra pages
 *
 * Vectors, matrices and the geometry behind them, with every computation run live on the reader's
 * own numbers: span and transformations, elimination and the four subspaces, determinants,
 * eigenvectors and diagonalisation, orthogonality and least squares, symmetric matrices, the
 * singular value decomposition, Markov chains and PageRank, and vector spaces beyond arrows.
 *
 * The first slugs (vectors-space … change-of-basis) are linked from other modules: keep them.
 */

interface LinearAlgebraPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const LINEAR_ALGEBRA_PAGES: LinearAlgebraPageInfo[] = [
  {
    slug: 'vectors-space',
    title: 'Vectors and Space',
    shortTitle: 'Vectors',
    description:
      'Arrows and lists of numbers are the same thing. Mix two vectors to reach any point, and watch the span collapse to a line when they line up',
    demoCount: 3,
  },
  {
    slug: 'transformations',
    title: 'Linear Transformations',
    shortTitle: 'Transformations',
    description:
      'A matrix is a record of where the basis vectors land. Drag them and watch the whole grid follow, in the plane and in space',
    demoCount: 3,
  },
  {
    slug: 'composition-inverses',
    title: 'Composition and Inverses',
    shortTitle: 'Composition',
    description:
      'Multiplying matrices means doing one transformation after another, so order matters. Undo a transformation, and find the ones that cannot be undone',
    demoCount: 3,
  },
  {
    slug: 'solving-systems',
    title: 'Solving Systems',
    shortTitle: 'Systems',
    description:
      'Gaussian elimination in exact fractions, row by row. See a system as crossing lines and as columns combining, and watch rounding wreck a nearly singular one',
    demoCount: 3,
  },
  {
    slug: 'rank-and-null-space',
    title: 'Rank and Null Space',
    shortTitle: 'Rank',
    description:
      'Every matrix has four fundamental subspaces. Rank and nullity trade off, and every solution is one particular solution plus the null space',
    demoCount: 3,
  },
  {
    slug: 'determinants',
    title: 'Determinants',
    shortTitle: 'Determinants',
    description:
      'The determinant is the factor by which a transformation scales area or volume, with a sign for flipping. Watch it reach zero as space collapses',
    demoCount: 3,
  },
  {
    slug: 'eigenvectors',
    title: 'Eigenvectors and Eigenvalues',
    shortTitle: 'Eigenvectors',
    description:
      'The directions a matrix only stretches. Hunt for them by hand, solve the characteristic polynomial, and see complex eigenvalues turn into rotation',
    demoCount: 3,
  },
  {
    slug: 'change-of-basis',
    title: 'Change of Basis',
    shortTitle: 'Change of Basis',
    description:
      'One vector, two coordinate systems. In its own eigenbasis a matrix becomes diagonal, its powers become easy, and the Fibonacci numbers get a formula',
    demoCount: 3,
  },
  {
    slug: 'orthogonality',
    title: 'Orthogonality',
    shortTitle: 'Orthogonality',
    description:
      'Dot products, projections and perpendicular bases. Run Gram–Schmidt step by step and factor a matrix into a rotation times a triangle',
    demoCount: 3,
  },
  {
    slug: 'least-squares',
    title: 'Least Squares',
    shortTitle: 'Least Squares',
    description:
      'When a system has no solution, find the closest thing. Fit lines and curves to real data, and see the fit as a projection onto a subspace',
    demoCount: 3,
  },
  {
    slug: 'symmetric-matrices',
    title: 'Symmetric Matrices',
    shortTitle: 'Symmetric',
    description:
      'Symmetric matrices have perpendicular eigenvectors and real eigenvalues. Turn circles into ellipses, tell bowls from saddles, and find the modes of a vibrating chain',
    demoCount: 3,
  },
  {
    slug: 'singular-value-decomposition',
    title: 'The Singular Value Decomposition',
    shortTitle: 'SVD',
    description:
      'Every matrix is a rotation, a stretch and another rotation. Compress an image rank by rank, and find the main directions in real data',
    demoCount: 3,
  },
  {
    slug: 'markov-and-pagerank',
    title: 'Markov Chains and PageRank',
    shortTitle: 'PageRank',
    description:
      'Multiply by a matrix again and again and a steady state appears. Rank the modules of this atlas by their links, and see what sets the speed',
    demoCount: 3,
  },
  {
    slug: 'beyond-arrows',
    title: 'Beyond Arrows',
    shortTitle: 'Beyond Arrows',
    description:
      'Anything you can add and scale is a vector. Differentiate polynomials with a matrix, see Fourier series as a change of basis, and meet quantum states',
    demoCount: 3,
  },
];

/**
 * Get page info by slug
 */
export function getLinearAlgebraPageInfo(slug: string): LinearAlgebraPageInfo | undefined {
  return LINEAR_ALGEBRA_PAGES.find((p) => p.slug === slug);
}

function getLinearAlgebraPageIndex(slug: string): number {
  return LINEAR_ALGEBRA_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousLinearAlgebraPage(slug: string): LinearAlgebraPageInfo | null {
  const index = getLinearAlgebraPageIndex(slug);
  return index > 0 ? LINEAR_ALGEBRA_PAGES[index - 1] : null;
}

export function getNextLinearAlgebraPage(slug: string): LinearAlgebraPageInfo | null {
  const index = getLinearAlgebraPageIndex(slug);
  return index >= 0 && index < LINEAR_ALGEBRA_PAGES.length - 1 ? LINEAR_ALGEBRA_PAGES[index + 1] : null;
}

/**
 * Get total number of demos across all pages
 */
export function getTotalLinearAlgebraDemos(): number {
  return LINEAR_ALGEBRA_PAGES.reduce((sum, p) => sum + p.demoCount, 0);
}
