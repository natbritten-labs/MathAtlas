import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { RIEMANN_PAGES, getTotalRiemannDemos } from '@/lib/riemann-hypothesis-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RiemannIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Riemann Hypothesis | MathAtlas',
  description:
    'The Riemann hypothesis was proved in November 2026, after 167 years. Count primes, continue the zeta function, find its zeros in your browser, rebuild the primes from them with the explicit formula, check zeros with Turing’s method, test the equivalent forms, and see what the theorem says and why it was so hard.',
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
  openGraph: {
    title: 'Riemann Hypothesis - The Zeros Behind the Primes',
    description:
      'Proved in November 2026 after 167 years. Find zeros of the zeta function yourself, rebuild the primes from them, and see exactly what the theorem says.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Riemann Hypothesis - The Zeros Behind the Primes',
    description: 'Open for 167 years and proved in November 2026, with every zero computed in front of you.',
  },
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
    >
      <p className="text-lg text-foreground/80">
        The Riemann hypothesis was proved in November 2026, by a machine-checked proof, 167 years
        after it was posed. In 1859 Bernhard Riemann wrote eight pages on counting primes and
        remarked, in passing, that certain numbers “very probably” all lie on one line; nobody
        could prove it until then. This module follows that remark from the question it answers to
        the proof and what it leaves to do, across{' '}
        <strong>{totalDemos} interactive demonstrations</strong> in which nothing is taken on
        trust: every zero you see is one your browser found. Count the primes and measure the error
        in the best smooth guess. Continue the zeta function across the whole plane, hunt its zeros
        along the critical line, and rebuild the primes from them one wave at a time. Drag a zero
        off the line to see what the theorem rules out, check the zeros up to a height you choose
        the way it was done before the proof, test its disguises, and visit a setting where it was
        a theorem long before 2026.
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
