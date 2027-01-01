import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { TDA_PAGES, getTotalTDADemos } from '@/lib/tda-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { TDARoom } from '@/components/TDA/Room/TDARoom';
import { TDAIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('tda'),
  description:
    'Grow circles around a cloud of points and watch loops appear and disappear. Read the resulting barcode to find persistent features in noisy data.',
  keywords: [
    'topological data analysis',
    'TDA',
    'persistent homology',
    'simplicial complex',
    'barcode',
    'persistence diagram',
    'Vietoris-Rips',
    'point cloud',
    'data science',
    'algebraic topology',
  ],
  ...moduleShareMetadata('tda'),
};

export default function TDAOverview() {
  const totalDemos = getTotalTDADemos();

  return (
    <ModuleOverviewLayout
      name="Topological Data Analysis"
      route="/tda"
      accentColor="cyan"
      icon={<TDAIcon size={64} />}
      pages={TDA_PAGES}
      room={<TDARoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/algebraic-topology" className="text-rose-600 dark:text-rose-400 hover:underline">
          Algebraic Topology
        </Link>
        {' '}for the homology theory persistent homology builds on,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink>
        {' '}for connectedness, the Euler characteristic and the spaces underneath, and{' '}
        <Link href="/machine-learning" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Machine Learning
        </Link>
        {' '}for the manifold hypothesis that motivates topological feature extraction.
      </p>
    </ModuleOverviewLayout>
  );
}
