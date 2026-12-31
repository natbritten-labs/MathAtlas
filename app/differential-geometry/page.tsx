import Link from 'next/link';
import type { Metadata } from 'next';
import {
  DIFFERENTIAL_GEOMETRY_PAGES,
  getTotalDifferentialGeometryDemos,
} from '@/lib/differential-geometry-config';
import { DifferentialGeometryRoom } from '@/components/DifferentialGeometry/Room/DifferentialGeometryRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { DifferentialGeometryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('differential-geometry'),
  description:
    'Follow a geodesic across a curved surface and transport a vector around a loop. See how the result reveals the surface’s curvature.',
  keywords: [
    'differential geometry',
    'curvature',
    'geodesics',
    'parallel transport',
    'minimal surfaces',
    'Gaussian curvature',
    'Frenet frame',
    'mathematics education',
  ],
  ...moduleShareMetadata('differential-geometry'),
};

export default function DifferentialGeometryOverview() {
  const totalDemos = getTotalDifferentialGeometryDemos();

  return (
    <ModuleOverviewLayout
      name="Differential Geometry"
      route="/differential-geometry"
      accentColor="teal"
      icon={<DifferentialGeometryIcon size={64} />}
      pages={DIFFERENTIAL_GEOMETRY_PAGES}
      room={<DifferentialGeometryRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for tangent spaces as vector spaces,{' '}
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for manifolds as smooth topological spaces, and{' '}
        <Link href="/relativity" className="text-amber-600 dark:text-amber-400 hover:underline">
          Relativity
        </Link>
        {' '}for curved spacetime as a pseudo-Riemannian manifold.
      </p>
    </ModuleOverviewLayout>
  );
}
