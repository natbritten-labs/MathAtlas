import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ALGEBRAIC_GEOMETRY_PAGES,
  getTotalAlgebraicGeometryDemos,
} from '@/lib/algebraic-geometry-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { AlgebraicGeometryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('algebraic-geometry'),
  description:
    'Plot the points where a polynomial vanishes and watch curves intersect. Explore singularities, elliptic curves and the 27 lines on a cubic surface.',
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
  ...moduleShareMetadata('algebraic-geometry'),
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
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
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
