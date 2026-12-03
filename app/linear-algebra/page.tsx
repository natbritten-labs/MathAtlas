import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LINEAR_ALGEBRA_PAGES, getTotalLinearAlgebraDemos } from '@/lib/linear-algebra-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LinearAlgebraIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Linear Algebra | MathAtlas',
  description:
    'Linear algebra with every computation run live: vectors and span, matrices as transformations, Gaussian elimination in exact fractions, rank and the four fundamental subspaces, determinants, eigenvectors and diagonalisation, orthogonality and QR, least squares on real data, symmetric matrices, the singular value decomposition and PCA, Markov chains and PageRank, and vector spaces of functions.',
  keywords: [
    'linear algebra',
    'vectors',
    'span',
    'linear transformations',
    'matrix multiplication',
    'Gaussian elimination',
    'row reduction',
    'rank',
    'null space',
    'four fundamental subspaces',
    'determinants',
    'eigenvectors',
    'eigenvalues',
    'diagonalisation',
    'change of basis',
    'Gram–Schmidt',
    'QR factorisation',
    'least squares',
    'spectral theorem',
    'singular value decomposition',
    'principal component analysis',
    'Markov chains',
    'PageRank',
    'vector spaces',
  ],
  openGraph: {
    title: 'Linear Algebra - Vectors, Matrices and the Geometry Behind Them',
    description:
      'Drag basis vectors and watch the grid transform, row-reduce in exact fractions, fit real data, compress an image with the SVD and rank this atlas with PageRank.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Linear Algebra - Vectors, Matrices and the Geometry Behind Them',
    description: 'Every computation run live on your own numbers, from span to the SVD and PageRank.',
  },
};

export default function LinearAlgebraOverview() {
  const totalDemos = getTotalLinearAlgebraDemos();

  return (
    <ModuleOverviewLayout
      name="Linear Algebra"
      route="/linear-algebra"
      accentColor="indigo"
      icon={<LinearAlgebraIcon size={64} />}
      pages={LINEAR_ALGEBRA_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Linear algebra is the mathematics of things you can add together and scale: arrows in space, lists
        of numbers, images, sound, probabilities, quantum states. A matrix is a machine that moves all of
        space at once, keeping lines straight and the origin fixed, and almost every question about it
        comes down to geometry: what it stretches, what it flattens, what it leaves pointing the same way.
        It is also the workhorse of modern computing, behind graphics, search engines, statistics and
        machine learning. This module builds it up through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>, each one computing on your own numbers:
        drag basis vectors and watch the grid follow, row-reduce systems in exact fractions, find the four
        fundamental subspaces, hunt for eigenvectors, run Gram–Schmidt, fit lines to real data, turn
        circles into ellipses, compress an image with the singular value decomposition, rank the modules
        of this atlas with PageRank, and differentiate polynomials with a matrix.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/machine-learning" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Machine Learning
        </Link>
        {' '}for matrices learning from data,{' '}
        <Link href="/statistics" className="text-sky-600 dark:text-sky-400 hover:underline">
          Statistics
        </Link>
        {' '}for regression and principal components in practice,{' '}
        <Link href="/diff-equations" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Differential Equations
        </Link>
        {' '}for matrix exponentials solving linear systems,{' '}
        <Link href="/quantum" className="text-purple-600 dark:text-purple-400 hover:underline">
          Quantum
        </Link>
        {' '}for states as vectors and observables as symmetric matrices,{' '}
        <Link href="/cryptography" className="text-teal-600 dark:text-teal-400 hover:underline">
          Cryptography
        </Link>
        {' '}for the lattices behind post-quantum encryption, and{' '}
        <Link href="/representation-theory" className="text-rose-600 dark:text-rose-400 hover:underline">
          Representation Theory
        </Link>
        {' '}for groups acting on vector spaces.
      </p>
    </ModuleOverviewLayout>
  );
}
