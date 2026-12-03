import Link from 'next/link';
import type { Metadata } from 'next';
import {
  MACHINE_LEARNING_PAGES,
  getTotalMachineLearningDemos,
} from '@/lib/machine-learning-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { MachineLearningIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Machine Learning | MathAtlas',
  description:
    'Machine learning through a mathematical lens — loss landscapes, PCA via SVD, kernels, backpropagation, Bayesian inference, information theory, equivariant convolutions, and the manifold hypothesis.',
  keywords: [
    'machine learning',
    'gradient descent',
    'PCA',
    'SVD',
    'kernels',
    'backpropagation',
    'Bayesian inference',
    'cross-entropy',
    'KL divergence',
    'convolutions',
    'equivariance',
    'manifold hypothesis',
    'mathematics education',
  ],
  openGraph: {
    title: 'Machine Learning - Interactive Mathematical Foundations',
    description:
      'Every ML idea is a math object — see them visually, from loss surfaces to manifolds.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Machine Learning - Interactive Mathematical Foundations',
    description:
      'Loss landscapes, eigendecompositions, kernels, manifolds — the math behind machine learning, visualized.',
  },
};

export default function MachineLearningOverview() {
  const totalDemos = getTotalMachineLearningDemos();

  return (
    <ModuleOverviewLayout
      name="Machine Learning"
      route="/machine-learning"
      accentColor="emerald"
      icon={<MachineLearningIcon size={64} />}
      pages={MACHINE_LEARNING_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Every machine learning idea is a mathematical object. Through{' '}
        <strong>{totalDemos} interactive demonstrations</strong> across loss
        landscapes, eigendecompositions, kernels, automatic differentiation,
        Bayesian inference, information theory, equivariance, and manifolds,
        see the math that quietly runs every model.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for eigenvectors and SVD,{' '}
        <Link href="/optimization" className="text-amber-600 dark:text-amber-400 hover:underline">
          Optimization
        </Link>
        {' '}for the foundations of gradient methods, and{' '}
        <Link href="/probability" className="text-blue-600 dark:text-blue-400 hover:underline">
          Probability
        </Link>
        {' '}for the priors and likelihoods behind Bayesian methods.
      </p>
    </ModuleOverviewLayout>
  );
}
