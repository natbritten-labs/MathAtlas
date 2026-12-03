import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HODGE_PAGES, getTotalHodgeDemos } from '@/lib/hodge-conjecture-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { HodgeIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Hodge Conjecture | MathAtlas',
  description:
    'The Hodge conjecture, one of the seven Millennium Prize problems, built from the ground up and computed live: holes and loops on surfaces, integrals that see holes, harmonic forms and heat flow, the Hodge decomposition, complex structure, the Hodge diamond, algebraic cycles, the Lefschetz (1,1) theorem, why the integer version fails, and where the problem stands.',
  keywords: [
    'Hodge conjecture',
    'Millennium Prize problems',
    'Hodge theory',
    'harmonic forms',
    'Hodge decomposition',
    'de Rham cohomology',
    'homology',
    'genus',
    'Riemann surfaces',
    'holomorphic forms',
    'Hodge diamond',
    'Hodge numbers',
    'K3 surface',
    'quintic threefold',
    'algebraic cycles',
    'Lefschetz (1,1) theorem',
    'Néron–Severi group',
    'elliptic curves',
    'complex multiplication',
    'abelian varieties',
    'Hodge classes',
    'Atiyah–Hirzebruch',
    'Kollár',
    'discrete exterior calculus',
  ],
  openGraph: {
    title: 'Hodge Conjecture - Which Holes Are Made of Equations?',
    description:
      'Count holes, let heat flow find harmonic forms, split flows in three, fill in Hodge diamonds and count the curves on a product of elliptic curves, then see what is proved and what is open.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hodge Conjecture - Which Holes Are Made of Equations?',
    description: 'The Millennium problem built from holes, harmonic forms and algebraic cycles, computed live.',
  },
};

export default function HodgeOverview() {
  const totalDemos = getTotalHodgeDemos();

  return (
    <ModuleOverviewLayout
      name="Hodge Conjecture"
      route="/hodge-conjecture"
      accentColor="cyan"
      icon={<HodgeIcon size={64} />}
      pages={HODGE_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Polynomial equations cut out curves, surfaces and their higher-dimensional cousins, and these
        shapes have holes. Some holes are traced out by smaller shapes cut out by equations. The Hodge
        conjecture, stated by W. V. D. Hodge in 1950 and one of the seven Millennium Prize problems,
        predicts exactly which ones: every hole of the balanced type it calls (p, p) should be, up to
        rational multiples, a combination of such shapes. It is still open. This module builds every
        ingredient through <strong>{totalDemos} interactive demonstrations</strong>, and computes each
        one live on surfaces you can turn and click. Count the holes of a pretzel and the loops round
        them, integrate flows that see only the holes, let heat flow settle on the harmonic form,
        split any flow into three parts, and turn harmonic forms by a right angle to find the complex
        structure. Then fill in Hodge diamonds, count the curves on a product of two elliptic curves
        as their lattices move, and see what has been proved, what has been claimed, and what is open.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/algebraic-geometry" className="text-violet-600 dark:text-violet-400 hover:underline">
          Algebraic Geometry
        </Link>
        {' '}for varieties, projective space and the 27 lines on a cubic surface,{' '}
        <Link href="/algebraic-topology" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Algebraic Topology
        </Link>
        {' '}for homology and cohomology in general,{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for curvature and Gauss–Bonnet,{' '}
        <Link href="/complex-analysis" className="text-orange-600 dark:text-orange-400 hover:underline">
          Complex Analysis
        </Link>
        {' '}for holomorphic functions,{' '}
        <Link href="/beautiful-varieties" className="text-fuchsia-600 dark:text-fuchsia-400 hover:underline">
          Beautiful Varieties
        </Link>
        {' '}for elliptic curves as doughnuts, and{' '}
        <Link href="/riemann-hypothesis" className="text-fuchsia-600 dark:text-fuchsia-400 hover:underline">
          Riemann Hypothesis
        </Link>
        {' '}for another Millennium problem.
      </p>
    </ModuleOverviewLayout>
  );
}
