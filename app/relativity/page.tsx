import Link from 'next/link';
import type { Metadata } from 'next';
import {
  RELATIVITY_PAGES,
  getTotalRelativityDemos,
} from '@/lib/relativity-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RelativityIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('relativity'),
  description:
    'Follow light through curved spacetime and compare clocks in different gravitational fields. Explore geodesics, black holes and cosmic expansion.',
  keywords: [
    'general relativity',
    'spacetime',
    'black holes',
    'gravitational lensing',
    'gravitational waves',
    'Einstein equations',
    'cosmology',
    'geodesics',
    'mathematics education',
  ],
  ...moduleShareMetadata('relativity'),
};

export default function RelativityOverview() {
  const totalDemos = getTotalRelativityDemos();

  return (
    <ModuleOverviewLayout
      name="General Relativity & Spacetime"
      route="/relativity"
      accentColor="amber"
      icon={<RelativityIcon size={64} />}
      pages={RELATIVITY_PAGES}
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
        {' '}for curved spacetime as a pseudo-Riemannian manifold,{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for the Lorentz group of spacetime symmetries,{' '}
        <Link href="/electromagnetism" className="text-purple-600 dark:text-purple-400 hover:underline">
          Electromagnetism
        </Link>
        {' '}for the prototype field theory that motivated special relativity, and{' '}
        <Link href="/black-holes" className="text-teal-600 dark:text-teal-400 hover:underline">
          Black Holes
        </Link>
        {' '}for horizons, orbits, ray-traced views and the first images in depth.
      </p>
    </ModuleOverviewLayout>
  );
}
