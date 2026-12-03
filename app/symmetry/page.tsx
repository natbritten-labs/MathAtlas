import Link from 'next/link';
import type { Metadata } from 'next';
import {
  SYMMETRY_PAGES,
  getTotalSymmetryDemos,
} from '@/lib/symmetry-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SymmetryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Symmetry & Tilings | MathAtlas',
  description:
    'Interactive exploration of symmetry groups, tessellations, Penrose tilings, wallpaper groups, Islamic geometric art, and quasicrystals. Learn through stunning visualizations.',
  keywords: [
    'symmetry',
    'tilings',
    'tessellations',
    'wallpaper groups',
    'Penrose tiling',
    'Islamic geometry',
    'kaleidoscope',
    'frieze patterns',
    'quasicrystals',
    'mathematics education',
  ],
  openGraph: {
    title: 'Symmetry & Tilings - Interactive Learning',
    description:
      'Explore symmetry through interactive demonstrations featuring kaleidoscopes, wallpaper groups, Penrose tilings, and Islamic geometric art.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Symmetry & Tilings - Interactive Learning',
    description:
      'Master symmetry through stunning visualizations: kaleidoscopes, tessellations, Penrose tilings, and quasicrystals.',
  },
};

export default function SymmetryOverview() {
  const totalDemos = getTotalSymmetryDemos();

  return (
    <ModuleOverviewLayout
      name="Symmetry & Tilings"
      route="/symmetry"
      accentColor="cyan"
      icon={<SymmetryIcon size={64} />}
      pages={SYMMETRY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Discover the mathematics of pattern and repetition through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Draw inside
        kaleidoscopes, paint wallpaper groups, grow Penrose tilings, and
        construct Islamic geometric art -- all powered by the deep structure
        of symmetry groups.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/group-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Group Theory
        </Link>
        {' '}for the abstract group axioms behind every symmetry pattern,{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for continuous symmetries of physical systems, and{' '}
        <Link href="/hyperbolic-geometry" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Hyperbolic Geometry
        </Link>
        {' '}for tilings of the hyperbolic plane that classical Euclid forbids.
      </p>
    </ModuleOverviewLayout>
  );
}
