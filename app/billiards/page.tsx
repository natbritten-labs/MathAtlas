import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BILLIARDS_PAGES, getTotalBilliardsDemos } from '@/lib/billiards-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { BilliardsIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Mathematical Billiards | MathAtlas',
  description:
    'A ball bouncing in a box — orderly in ellipses, chaotic in the Bunimovich stadium, still mysterious in obtuse triangles. Unfolding to translation surfaces, rooms you cannot light, and outer billiards orbits that escape to infinity.',
  keywords: [
    'mathematical billiards',
    'Bunimovich stadium',
    'Sinai billiard',
    'Poncelet porism',
    'caustics',
    'Birkhoff conjecture',
    'periodic billiard paths',
    'Fagnano orbit',
    'obtuse triangle billiards',
    'translation surfaces',
    'Veech dichotomy',
    'illumination problem',
    'Tokarsky unilluminable room',
    'outer billiards',
    'Penrose kite',
  ],
  ...moduleShareMetadata('billiards'),
};

export default function BilliardsOverview() {
  const totalDemos = getTotalBilliardsDemos();

  return (
    <ModuleOverviewLayout
      name="Mathematical Billiards"
      route="/billiards"
      accentColor="emerald"
      icon={<BilliardsIcon size={64} />}
      pages={BILLIARDS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        A ball rolls across a frictionless table and bounces off the walls, angle in equal to angle
        out. That one rule is enough to produce perfect order, genuine chaos, and questions nobody can
        answer &mdash; <strong>{totalDemos} interactive demonstrations</strong>. In an ellipse every
        path hugs an invisible curve forever; straighten two sides into a stadium and two balls launched
        a billionth apart soon have nothing to do with each other. Every acute triangle has a closed
        path, but nobody knows whether every obtuse one does. Reflect the table instead of the ball
        and billiards becomes straight lines on surfaces with holes. Light a candle in a mirrored
        room and some points can stay dark. And play the game outside the table, and an orbit can
        escape to infinity.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/diff-equations" className="text-sky-600 dark:text-sky-400 hover:underline">
          Differential Equations
        </Link>
        {' '}for chaos in flows,{' '}
        <Link href="/fractals" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Fractals
        </Link>
        {' '}for self-similar sets like the pentagon’s outer-billiard picture,{' '}
        <Link href="/topology" className="text-teal-600 dark:text-teal-400 hover:underline">
          Topology
        </Link>
        {' '}for the surfaces billiard tables unfold into, and{' '}
        <Link href="/frontier-geometry" className="text-orange-600 dark:text-orange-400 hover:underline">
          Frontier Geometry
        </Link>
        {' '}for more open problems about shapes in the plane.
      </p>
    </ModuleOverviewLayout>
  );
}
