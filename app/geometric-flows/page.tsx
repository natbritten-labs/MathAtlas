import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  GEOMETRIC_FLOWS_PAGES,
  getTotalGeometricFlowsDemos,
} from '@/lib/geometric-flows-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GeometricFlowsRoom } from '@/components/GeometricFlows/Room/GeometricFlowsRoom';
import { GeometricFlowsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('geometric-flows'),
  description:
    'Watch a curve shrink and heat spread across a surface. Explore how curvature drives geometric flows and where singularities can form.',
  keywords: [
    'geometric flows',
    'heat equation',
    'curve shortening flow',
    'mean curvature flow',
    'ricci flow',
    'poincare conjecture',
    'differential geometry',
    'mathematics education',
  ],
  ...moduleShareMetadata('geometric-flows'),
};

export default function GeometricFlowsOverview() {
  const totalDemos = getTotalGeometricFlowsDemos();

  return (
    <ModuleOverviewLayout
      name="Geometric Flows"
      route="/geometric-flows"
      accentColor="orange"
      icon={<GeometricFlowsIcon size={64} />}
      pages={GEOMETRIC_FLOWS_PAGES}
      room={<GeometricFlowsRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for the curvatures these flows evolve,{' '}
        <Link href="/diff-equations" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Differential Equations
        </Link>
        {' '}for laws of change in time alone, and{' '}
        <ModuleLink href="/topology">Topology</ModuleLink>
        {' '}for the classification of surfaces that flows respect.
      </p>
    </ModuleOverviewLayout>
  );
}
