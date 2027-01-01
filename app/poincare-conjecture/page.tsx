import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { POINCARE_PAGES, getTotalPoincareDemos } from '@/lib/poincare-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { PoincareIcon } from '@/components/shared/ModuleIcons';
import { PoincareRoom } from '@/components/Poincare/Room/PoincareRoom';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('poincare-conjecture'),
  description:
    'Compare loops on a sphere and a torus, build three-dimensional spaces and see how Ricci flow helped prove the Poincaré conjecture.',
  keywords: [
    'Poincaré conjecture',
    'Perelman',
    'Ricci flow',
    'Hamilton',
    'geometrisation conjecture',
    'Thurston',
    '3-manifolds',
    '3-sphere',
    'fundamental group',
    'simply connected',
    'classification of surfaces',
    'Euler characteristic',
    'Poincaré homology sphere',
    'binary icosahedral group',
    'lens spaces',
    'Heegaard splitting',
    'Dehn surgery',
    'h-cobordism',
    'hyperbolic geometry',
    'neckpinch',
    'Millennium Prize Problems',
    'exotic spheres',
  ],
  ...moduleShareMetadata('poincare-conjecture'),
};

export default function PoincareOverview() {
  const totalDemos = getTotalPoincareDemos();

  return (
    <ModuleOverviewLayout
      name="Poincaré Conjecture"
      route="/poincare-conjecture"
      accentColor="rose"
      icon={<PoincareIcon size={64} />}
      pages={POINCARE_PAGES}
      room={<PoincareRoom />}
    >
      <p className="text-lg text-foreground/80">
        In 1904 Henri Poincaré asked a question about the shape of space. A loop of string on the surface of
        a ball can always be pulled tight to a point; on a doughnut it can get stuck. Is a closed
        three-dimensional space in which every loop can be pulled tight necessarily a 3-sphere, the
        three-dimensional cousin of the ball’s surface? The question resisted a century of attempts, was
        settled in every other dimension first, and was finally answered by Grigori Perelman in 2002 and
        2003, using Richard Hamilton’s Ricci flow to let the shape of space smooth itself out. This module
        follows the whole story through <strong>{totalDemos} interactive demonstrations</strong>: lasso
        spheres and doughnuts, glue polygons into every closed surface, compute fundamental groups, fly
        through the 3-sphere, build Poincaré’s own counterexample to his first guess, glue and cut
        3-manifolds, fly through flat, spherical and hyperbolic spaces from the inside, and watch curvature
        flow, necks pinch and surgery restart the flow.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/geometric-flows" className="text-orange-600 dark:text-orange-400 hover:underline">
          Geometric Flows
        </Link>
        {' '}for curve shortening, mean curvature flow and Ricci flow in general,{' '}
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}and{' '}
        <Link href="/algebraic-topology" className="text-rose-600 dark:text-rose-400 hover:underline">
          Algebraic Topology
        </Link>
        {' '}for invariants of spaces,{' '}
        <Link href="/hyperbolic-geometry" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Hyperbolic Geometry
        </Link>
        {' '}for the geometry most 3-manifolds carry,{' '}
        <Link href="/hopf-fibration" className="text-purple-600 dark:text-purple-400 hover:underline">
          Hopf Fibration
        </Link>
        {' '}for the 3-sphere filled with linked circles, and{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for curvature.
      </p>
    </ModuleOverviewLayout>
  );
}
