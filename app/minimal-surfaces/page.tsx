import Link from 'next/link';
import type { Metadata } from 'next';
import {
  MINIMAL_SURFACES_PAGES,
  getTotalMinimalSurfacesDemos,
} from '@/lib/minimal-surfaces-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { MinimalSurfacesRoom } from '@/components/MinimalSurfaces/Room/MinimalSurfacesRoom';
import { MinimalSurfacesIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('minimal-surfaces'),
  description:
    'Stretch a soap film across a boundary and see which shapes remain stable. Explore minimal surfaces, mean curvature and Plateau’s problem.',
  keywords: [
    'minimal surfaces',
    'soap films',
    'soap bubbles',
    'plateau problem',
    'gyroid',
    'triply periodic',
    'weierstrass representation',
    'calculus of variations',
    'costa surface',
    'catenoid',
    'mathematics education',
  ],
  ...moduleShareMetadata('minimal-surfaces'),
};

export default function MinimalSurfacesOverview() {
  const totalDemos = getTotalMinimalSurfacesDemos();

  return (
    <ModuleOverviewLayout
      name="Minimal Surfaces & Soap Films"
      route="/minimal-surfaces"
      accentColor="cyan"
      icon={<MinimalSurfacesIcon size={64} />}
      pages={MINIMAL_SURFACES_PAGES}
      room={<MinimalSurfacesRoom />}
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
        {' '}for the mean-curvature-zero condition that defines minimality,{' '}
        <Link href="/optimization" className="text-amber-600 dark:text-amber-400 hover:underline">
          Optimization
        </Link>
        {' '}for the variational principle that surfaces minimize, and{' '}
        <Link href="/geometric-flows" className="text-orange-600 dark:text-orange-400 hover:underline">
          Geometric Flows
        </Link>
        {' '}for mean curvature flow as a path toward minima.
      </p>
    </ModuleOverviewLayout>
  );
}
