import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  RANDOM_MATRIX_PAGES,
  getTotalRandomMatrixDemos,
} from '@/lib/random-matrix-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RandomMatrixIcon } from '@/components/shared/ModuleIcons';
import { RandomMatrixRoom } from '@/components/RandomMatrix/Room/RandomMatrixRoom';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('random-matrix'),
  description:
    'Generate random matrices and plot their eigenvalues. Watch the semicircle law emerge and compare the gaps between neighboring eigenvalues.',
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
  ...moduleShareMetadata('random-matrix'),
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
      room={<RandomMatrixRoom />}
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
