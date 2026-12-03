import Link from 'next/link';
import type { Metadata } from 'next';
import {
  HYPERBOLIC_GEOMETRY_PAGES,
  getTotalHyperbolicGeometryDemos,
} from '@/lib/hyperbolic-geometry-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { HyperbolicGeometryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Hyperbolic Geometry | MathAtlas',
  description:
    'Interactive exploration of Hyperbolic Geometry — Poincare disk, tilings, Mobius transformations, geodesics, and non-Euclidean worlds.',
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
  openGraph: {
    title: 'Hyperbolic Geometry - Interactive Learning',
    description:
      'Explore non-Euclidean geometry through GPU-accelerated tilings, interactive Mobius transformations, and stunning visualizations.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hyperbolic Geometry - Interactive Learning',
    description:
      'Navigate infinite tilings, trace geodesics, and fly through hyperbolic 3-space — all in your browser.',
  },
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
    >
      <p className="text-lg text-foreground/80">
        Explore the spectacular world of non-Euclidean geometry through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Navigate
        infinite tilings, trace geodesics that curve through the Poincare
        disk, and fly through hyperbolic 3-space — all in your browser.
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
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for hyperbolic surfaces as quotients of H².
      </p>
    </ModuleOverviewLayout>
  );
}
