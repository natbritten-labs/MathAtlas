/**
 * Machine Learning Learning Path Configuration
 *
 * Math-first lessons: each centers on a real mathematical object that ML uses.
 * Lessons cross-reference linear algebra, optimization, probability,
 * information theory, differential geometry, representation theory, and TDA.
 */

interface MachineLearningPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const MACHINE_LEARNING_PAGES: MachineLearningPageInfo[] = [
  {
    slug: 'loss-landscapes',
    title: 'Loss Landscapes & Gradient Descent',
    shortTitle: 'Loss Landscapes',
    description:
      'A loss function is a surface — training is rolling down it. Compare gradient descent, momentum, and Newton on real landscapes.',
    demoCount: 4,
  },
  {
    slug: 'linear-regression',
    title: 'Linear Regression as Projection',
    shortTitle: 'Regression',
    description:
      'Least squares is orthogonal projection onto a column space. Regularization is projection with a soft constraint.',
    demoCount: 3,
  },
  {
    slug: 'pca',
    title: 'PCA = Eigenvectors of Covariance',
    shortTitle: 'PCA',
    description:
      'Principal components are eigenvectors of the covariance matrix — equivalently, the SVD of the centered data.',
    demoCount: 3,
  },
  {
    slug: 'kernels',
    title: 'Kernels & Feature Spaces',
    shortTitle: 'Kernels',
    description:
      'Positive-definite kernels are inner products in implicit Hilbert spaces. The kernel trick makes nonlinear linear.',
    demoCount: 3,
  },
  {
    slug: 'backpropagation',
    title: 'Backpropagation is the Chain Rule',
    shortTitle: 'Backprop',
    description:
      'Reverse-mode automatic differentiation on a computational DAG. The chain rule, organized for efficiency.',
    demoCount: 3,
  },
  {
    slug: 'bayesian-inference',
    title: 'Bayesian Inference',
    shortTitle: 'Bayesian',
    description:
      'Posterior equals likelihood times prior, normalized. Watch beliefs update as evidence arrives.',
    demoCount: 3,
  },
  {
    slug: 'information-theory',
    title: 'Information Theory in ML',
    shortTitle: 'Information',
    description:
      'Entropy, KL divergence, and cross-entropy — why log-loss is the natural objective for classification.',
    demoCount: 3,
  },
  {
    slug: 'convolutions-equivariance',
    title: 'Convolutions & Equivariance',
    shortTitle: 'Convolutions',
    description:
      'Convolution as group action. CNNs are equivariant maps — representation theory inside every neural network.',
    demoCount: 4,
  },
  {
    slug: 'manifold-hypothesis',
    title: 'The Manifold Hypothesis',
    shortTitle: 'Manifolds',
    description:
      'High-dimensional data lives on low-dimensional manifolds. t-SNE, UMAP, and autoencoders unfold them.',
    demoCount: 3,
  },
];

/**
 * Get page info by slug
 */
export function getMachineLearningPageInfo(
  slug: string
): MachineLearningPageInfo | undefined {
  return MACHINE_LEARNING_PAGES.find((p) => p.slug === slug);
}

/**
 * Get the index of a page in the learning path
 */
function getMachineLearningPageIndex(slug: string): number {
  return MACHINE_LEARNING_PAGES.findIndex((p) => p.slug === slug);
}

/**
 * Get previous page in the learning path
 */
export function getPreviousMachineLearningPage(
  slug: string
): MachineLearningPageInfo | null {
  const index = getMachineLearningPageIndex(slug);
  return index > 0 ? MACHINE_LEARNING_PAGES[index - 1] : null;
}

/**
 * Get next page in the learning path
 */
export function getNextMachineLearningPage(
  slug: string
): MachineLearningPageInfo | null {
  const index = getMachineLearningPageIndex(slug);
  return index >= 0 && index < MACHINE_LEARNING_PAGES.length - 1
    ? MACHINE_LEARNING_PAGES[index + 1]
    : null;
}

/**
 * Get total number of demos across all pages
 */
export function getTotalMachineLearningDemos(): number {
  return MACHINE_LEARNING_PAGES.reduce(
    (sum, page) => sum + page.demoCount,
    0
  );
}
