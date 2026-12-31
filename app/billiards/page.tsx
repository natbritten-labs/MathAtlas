import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { BilliardsRoom } from '@/components/Billiards/Room/BilliardsRoom';
import { BILLIARDS_PAGES, getTotalBilliardsDemos } from '@/lib/billiards-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { BilliardsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('billiards'),
  description:
    'Aim a ball across a circular, elliptical or stadium table. Compare paths from nearly identical shots to see when motion becomes chaotic.',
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
      room={<BilliardsRoom />}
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
        <ModuleLink href="/diff-equations">
          Differential Equations
        </ModuleLink>
        {' '}for chaos in flows,{' '}
        <ModuleLink href="/chaos">Chaos</ModuleLink> for how small errors grow,{' '}
        <ModuleLink href="/fractals">
          Fractals
        </ModuleLink>
        {' '}for self-similar sets like the pentagon’s outer-billiard picture,{' '}
        <ModuleLink href="/topology">
          Topology
        </ModuleLink>
        {' '}for the surfaces billiard tables unfold into, and{' '}
        <ModuleLink href="/frontier-geometry">
          Frontier Geometry
        </ModuleLink>
        {' '}for more open problems about shapes in the plane.
      </p>
    </ModuleOverviewLayout>
  );
}
