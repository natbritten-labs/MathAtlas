import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  RANDOM_MATRIX_PAGES,
  getTotalRandomMatrixDemos,
} from '@/lib/random-matrix-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RandomMatrixIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Random Matrix Theory | MathAtlas',
  description:
    'Interactive exploration of random matrix theory — the Wigner semicircle law, eigenvalue repulsion, the Tracy–Widom distribution, universality, and the unexplained agreement between the Riemann zeta zeros and the eigenvalues of random Hermitian matrices.',
  keywords: [
    'random matrix theory',
    'Wigner semicircle law',
    'eigenvalue repulsion',
    'Tracy-Widom distribution',
    'GUE',
    'GOE',
    'universality',
    'Riemann zeta zeros',
    'Montgomery pair correlation',
    'Marchenko-Pastur',
    'mathematics education',
  ],
  openGraph: {
    title: 'Random Matrix Theory - Interactive Learning',
    description:
      'Fill a matrix with noise, watch its eigenvalues form a semicircle and refuse to touch — then find the same spacing law in the zeros of the Riemann zeta function.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Random Matrix Theory - Interactive Learning',
    description:
      'Fill a matrix with noise, watch its eigenvalues form a semicircle and refuse to touch — then find the same spacing law in the zeros of the Riemann zeta function.',
  },
};

export default function RandomMatrixOverview() {
  const totalDemos = getTotalRandomMatrixDemos();

  return (
    <ModuleOverviewLayout
      name="Random Matrices"
      route="/random-matrix"
      accentColor="cyan"
      icon={<RandomMatrixIcon size={64} />}
      pages={RANDOM_MATRIX_PAGES}
    >
      <p className="text-lg text-foreground/80 text-pretty">
        Fill a large matrix with pure noise and its eigenvalues do something
        no one has any right to expect: they settle into a precise semicircle,
        and they refuse to sit close to one another. In 1972, over tea at
        Princeton, a number theorist described the spacing of the zeros of the
        Riemann zeta function to a physicist, who recognised it instantly as
        the spacing of those same eigenvalues — the statistics of heavy atomic
        nuclei. Across{' '}
        <strong>{totalDemos} interactive demonstrations</strong>, generate the
        matrices, compute the zeros, and watch two calculations with nothing
        in common land on the same curve. Nobody knows why.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/number-theory" className="text-amber-600 dark:text-amber-400 hover:underline">
          Number Theory
        </Link>
        {' '}for the zeta function itself,{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for what an eigenvalue is, and{' '}
        <Link href="/probability" className="text-amber-600 dark:text-amber-400 hover:underline">
          Probability
        </Link>
        {' '}for the limit theorems this subject quietly replaces.
      </p>
    </ModuleOverviewLayout>
  );
}
