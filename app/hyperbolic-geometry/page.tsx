import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  HYPERBOLIC_GEOMETRY_PAGES,
  getTotalHyperbolicGeometryDemos,
} from '@/lib/hyperbolic-geometry-config';
import { HyperbolicRoom } from '@/components/HyperbolicGeometry/Room/HyperbolicRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { HyperbolicGeometryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('hyperbolic-geometry'),
  description:
    'Draw geodesics in the Poincaré disk and compare models of the hyperbolic plane. See why tiles look smaller near the boundary.',
  keywords: [
    'hyperbolic geometry',
    'non-Euclidean geometry',
    'Poincare disk',
    'hyperbolic tilings',
    'Mobius transformations',
    'geodesics',
    'tessellations',
    'mathematics education',
  ],
  ...moduleShareMetadata('hyperbolic-geometry'),
};

export default function HyperbolicGeometryOverview() {
  const totalDemos = getTotalHyperbolicGeometryDemos();

  return (
    <ModuleOverviewLayout
      name="Hyperbolic Geometry"
      route="/hyperbolic-geometry"
      accentColor="indigo"
      icon={<HyperbolicGeometryIcon size={64} />}
      pages={HYPERBOLIC_GEOMETRY_PAGES}
      room={<HyperbolicRoom />}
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
        {' '}for the Riemannian metric of negative curvature,{' '}
        <Link href="/group-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Group Theory
        </Link>
        {' '}for the isometry groups of the hyperbolic plane, and{' '}
        <ModuleLink href="/topology">Topology</ModuleLink>
        {' '}for surfaces glued from polygons.
      </p>
    </ModuleOverviewLayout>
  );
}
