import Link from 'next/link';
import type { Metadata } from 'next';
import {
  SYMMETRY_PAGES,
  getTotalSymmetryDemos,
} from '@/lib/symmetry-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SymmetryRoom } from '@/components/Symmetry/Room/SymmetryRoom';
import { SymmetryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('symmetry'),
  description:
    'Build a pattern from reflections and rotations. Compare frieze patterns, kaleidoscopes and tilings to see which moves leave a design unchanged.',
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
  ...moduleShareMetadata('symmetry'),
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
      room={<SymmetryRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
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
