import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ALGEBRAIC_GEOMETRY_PAGES,
  getTotalAlgebraicGeometryDemos,
} from '@/lib/algebraic-geometry-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { AlgebraicGeometryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Algebraic Geometry | MathAtlas',
  description:
    'Interactive exploration of Algebraic Geometry — affine varieties, projective space, algebraic surfaces, elliptic curves, the Nullstellensatz, blow-ups, and the 27 lines on a cubic surface.',
  keywords: [
    'algebraic geometry',
    'algebraic varieties',
    'elliptic curves',
    'projective space',
    'bezout theorem',
    'nullstellensatz',
    'blow-up',
    'cubic surface',
    '27 lines',
    'barth sextic',
    'mathematics education',
  ],
  openGraph: {
    title: 'Algebraic Geometry - Interactive Learning',
    description:
      'Where algebra meets geometry — explore varieties, curves, and surfaces through stunning 3D visualizations.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Algebraic Geometry - Interactive Learning',
    description:
      'From elliptic curves to the 27 lines — algebraic geometry through interactive 3D demonstrations.',
  },
};

export default function AlgebraicGeometryOverview() {
  const totalDemos = getTotalAlgebraicGeometryDemos();

  return (
    <ModuleOverviewLayout
      name="Algebraic Geometry"
      route="/algebraic-geometry"
      accentColor="violet"
      icon={<AlgebraicGeometryIcon size={64} />}
      pages={ALGEBRAIC_GEOMETRY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Where algebra meets geometry — explore varieties, curves, and surfaces
        through <strong>{totalDemos} interactive demonstrations</strong> spanning
        affine varieties, projective space, elliptic curves, the Nullstellensatz,
        blow-ups, and the 27 lines on a cubic surface.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/beautiful-varieties" className="text-fuchsia-600 dark:text-fuchsia-400 hover:underline">
          Beautiful Varieties
        </Link>
        {' '}for a gallery of the field&apos;s most stunning objects,{' '}
        <Link href="/rings-and-fields" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Rings &amp; Fields
        </Link>
        {' '}for the coordinate rings that encode every variety algebraically,{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for the smooth structures behind complex projective varieties, and{' '}
        <Link href="/category-theory" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Category Theory
        </Link>
        {' '}for the functorial perspective Grothendieck made central.
      </p>
    </ModuleOverviewLayout>
  );
}
