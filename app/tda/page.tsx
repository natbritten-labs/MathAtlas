import Link from 'next/link';
import type { Metadata } from 'next';
import { TDA_PAGES, getTotalTDADemos } from '@/lib/tda-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { TDAIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Topological Data Analysis | MathAtlas',
  description:
    'Apply algebraic topology to discover the shape of data. Learn persistent homology, simplicial complexes, and barcodes through interactive visualizations.',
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
  openGraph: {
    title: 'Topological Data Analysis | MathAtlas',
    description:
      'Apply algebraic topology to discover the shape of data through interactive visualizations.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Topological Data Analysis | MathAtlas',
    description:
      'Apply algebraic topology to discover the shape of data.',
  },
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
    >
      <p className="text-lg text-foreground/80">
        Discover the <strong>shape of data</strong> using algebraic topology
        through <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/algebraic-topology" className="text-rose-600 dark:text-rose-400 hover:underline">
          Algebraic Topology
        </Link>
        {' '}for the homology theory persistent homology builds on,{' '}
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for the simplicial complexes that turn point clouds into shapes, and{' '}
        <Link href="/machine-learning" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Machine Learning
        </Link>
        {' '}for the manifold hypothesis that motivates topological feature extraction.
      </p>
    </ModuleOverviewLayout>
  );
}
