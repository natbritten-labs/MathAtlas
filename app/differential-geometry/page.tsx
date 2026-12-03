import Link from 'next/link';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import {
  DIFFERENTIAL_GEOMETRY_PAGES,
  getTotalDifferentialGeometryDemos,
} from '@/lib/differential-geometry-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { DifferentialGeometryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Differential Geometry | MathAtlas',
  description:
    'Interactive exploration of Differential Geometry - curvature-colored surfaces, geodesics, parallel transport, and minimal surfaces. Learn through stunning 3D visualizations.',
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
  openGraph: {
    title: 'Differential Geometry - Interactive Learning',
    description:
      `Explore Differential Geometry through ${moduleCountsText('differential-geometry')} featuring curvature-colored surfaces and animated geodesics.`,
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Differential Geometry - Interactive Learning',
    description:
      'Master Differential Geometry through 3D visualization: curves, surfaces, curvature, and geodesics.',
  },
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
    >
      <p className="text-lg text-foreground/80">
        Explore the geometry of curves and surfaces through{' '}
        <strong>{totalDemos} interactive demonstrations</strong> featuring
        curvature-colored surfaces, animated geodesics, and parallel transport
        visualizations.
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
