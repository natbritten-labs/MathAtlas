import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { INTEGRAL_CALCULUS_PAGES, getTotalIntegralCalculusDemos } from '@/lib/integral-calculus-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { IntegralCalculusIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Integral Calculus | MathAtlas',
  description:
    'Interactive integral calculus: area and the Fundamental Theorem, techniques of integration, numerical integration, improper integrals, volumes of revolution, arc length and work, sequences and series, and Taylor series.',
  keywords: [
    'calculus',
    'integral calculus',
    'Fundamental Theorem of Calculus',
    'Riemann sums',
    'integration',
    'u-substitution',
    'integration by parts',
    'partial fractions',
    'Simpson’s rule',
    'improper integrals',
    'Gabriel’s horn',
    'volumes of revolution',
    'shell method',
    'arc length',
    'infinite series',
    'convergence tests',
    'Taylor series',
  ],
  openGraph: {
    title: 'Integral Calculus',
    description:
      'Interactive integral calculus: area and the Fundamental Theorem, techniques of integration, numerical integration, improper integrals, volumes of revolution, arc length and work, sequences and series, and Taylor series.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Integral Calculus',
    description: 'Areas, volumes and infinite sums: the Fundamental Theorem, integration techniques, solids of revolution, series, and Taylor polynomials.',
  },
};

export default function IntegralCalculusOverview() {
  const totalDemos = getTotalIntegralCalculusDemos();

  return (
    <ModuleOverviewLayout
      name="Integral Calculus"
      route="/integral-calculus"
      accentColor="indigo"
      icon={<IntegralCalculusIcon size={64} />}
      pages={INTEGRAL_CALCULUS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Integration adds up infinitely many infinitely thin pieces, and series add up infinitely many
        numbers &mdash; <strong>{totalDemos} interactive demonstrations</strong> of both. Fill the area under a
        curve with rectangles, watch area grow as a function of its right edge, and see why its slope is the
        curve you started with: the Fundamental Theorem, where slope and area undo each other. Stretch an axis to see
        why substitution works, and fill a rectangle with two areas to see integration by parts. Race the
        trapezoid rule against Simpson’s parabolas, and fill Gabriel’s horn with paint it could never cover.
        Spin regions into solids and slice them into disks and shells. Stack blocks into a tower that leans
        as far as you like, rearrange a series to add up to any number you choose, and watch Taylor
        polynomials wrap themselves around a function.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/differential-calculus" className="text-blue-600 dark:text-blue-400 hover:underline">
          Differential Calculus
        </Link>
        {' '}for limits and derivatives,{' '}
        <Link href="/vector-calculus" className="text-purple-600 dark:text-purple-400 hover:underline">
          Vector Calculus
        </Link>
        {' '}for integrals in several variables and polar curves,{' '}
        <Link href="/fourier" className="text-sky-600 dark:text-sky-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for series made of sines and cosines, and{' '}
        <Link href="/complex-analysis" className="text-orange-600 dark:text-orange-400 hover:underline">
          Complex Analysis
        </Link>
        {' '}for why power series converge in discs.
      </p>
    </ModuleOverviewLayout>
  );
}
