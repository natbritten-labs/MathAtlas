import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DIFFERENTIAL_CALCULUS_PAGES, getTotalDifferentialCalculusDemos } from '@/lib/differential-calculus-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { DifferentialCalculusIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Differential Calculus: Limits and Derivatives | MathAtlas',
  description:
    'Interactive differential calculus: rates of change, limits and ε–δ, continuity, the derivative, differentiation rules, implicit differentiation and related rates, optimization, the mean value theorem, linear approximation and Newton’s method.',
  keywords: [
    'calculus',
    'differential calculus',
    'derivative',
    'limits',
    'epsilon delta',
    'continuity',
    'intermediate value theorem',
    'product rule',
    'chain rule',
    'related rates',
    'optimization',
    'mean value theorem',
    'Newton’s method',
    'l’Hôpital’s rule',
    'Riemann sums',
    'fundamental theorem of calculus',
  ],
  openGraph: {
    title: 'Differential Calculus - Limits and Derivatives',
    description:
      'Interactive differential calculus: rates of change, limits and ε–δ, continuity, the derivative, differentiation rules, implicit differentiation and related rates, optimization, the mean value theorem, linear approximation and Newton’s method.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Differential Calculus - Limits and Derivatives',
    description: 'How fast is it changing right now? Limits, derivatives, and the theorem that ties slope to area.',
  },
};

export default function DifferentialCalculusOverview() {
  const totalDemos = getTotalDifferentialCalculusDemos();

  return (
    <ModuleOverviewLayout
      name="Differential Calculus"
      route="/differential-calculus"
      accentColor="blue"
      icon={<DifferentialCalculusIcon size={64} />}
      pages={DIFFERENTIAL_CALCULUS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Calculus begins with one question: how fast is something changing <em>right now</em>? Answering it
        takes a new idea, the limit, and it leads to the derivative, a machine for turning any curve into its
        slope &mdash; <strong>{totalDemos} interactive demonstrations</strong>. Shrink a secant line until it
        becomes a tangent and zoom into a curve until it turns straight. Play the ε–δ game, hunt roots by
        bisection, and steady a wobbly table. Draw any curve and watch its derivative appear, type any formula
        and watch a machine differentiate it, slide a ladder down a wall, fold the biggest box, and race
        Newton’s method to a root, or watch it paint a fractal.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/integral-calculus" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Integral Calculus
        </Link>
        {' '}for area, the Fundamental Theorem that ties it to slope, and Taylor series,{' '}
        <Link href="/vector-calculus" className="text-purple-600 dark:text-purple-400 hover:underline">
          Vector Calculus
        </Link>
        {' '}for the same ideas in several variables, and{' '}
        <Link href="/real-analysis" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Real Analysis
        </Link>
        {' '}for the rigorous foundations underneath.
      </p>
    </ModuleOverviewLayout>
  );
}
