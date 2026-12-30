import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { RIEMANN_PAGES, getTotalRiemannDemos } from '@/lib/riemann-hypothesis-config';
import { RiemannRoom } from '@/components/Riemann/Room/RiemannRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RiemannIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('riemann-hypothesis'),
  description:
    'Count primes and locate zeros of the Riemann zeta function. See how the zeros contribute to an estimate of the number of primes below a given value.',
  keywords: [
    'Riemann hypothesis',
    'Riemann zeta function',
    'zeta zeros',
    'critical line',
    'prime number theorem',
    'prime counting function',
    'explicit formula',
    'Euler product',
    'analytic continuation',
    'functional equation',
    'Riemann-Siegel formula',
    'Gram points',
    'Turing’s method',
    'Mertens function',
    'Skewes number',
    'Montgomery pair correlation',
    'de Bruijn-Newman constant',
    'Dirichlet L-functions',
    'generalised Riemann hypothesis',
    'Weil conjectures',
    'Millennium Prize Problems',
  ],
  ...moduleShareMetadata('riemann-hypothesis'),
};

export default function RiemannHypothesisOverview() {
  const totalDemos = getTotalRiemannDemos();

  return (
    <ModuleOverviewLayout
      name="Riemann Hypothesis"
      route="/riemann-hypothesis"
      accentColor="fuchsia"
      icon={<RiemannIcon size={64} />}
      pages={RIEMANN_PAGES}
      room={<RiemannRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/number-theory" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Number Theory
        </Link>
        {' '}for primes and a first look at zeta,{' '}
        <Link href="/complex-analysis" className="text-purple-600 dark:text-purple-400 hover:underline">
          Complex Analysis
        </Link>
        {' '}for analytic functions and contour integrals,{' '}
        <Link href="/random-matrix" className="text-rose-600 dark:text-rose-400 hover:underline">
          Random Matrix Theory
        </Link>
        {' '}for the statistics the zeros share with nuclei,{' '}
        <Link href="/langlands-program" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Langlands Program
        </Link>
        {' '}for the wider family of L-functions,{' '}
        <Link href="/fourier" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for waves and the Poisson summation formula, and{' '}
        <Link href="/algebraic-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Algebraic Geometry
        </Link>
        {' '}for curves over finite fields.
      </p>
    </ModuleOverviewLayout>
  );
}
