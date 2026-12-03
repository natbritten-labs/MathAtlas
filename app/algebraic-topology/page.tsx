import Link from 'next/link';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import {
  ALGEBRAIC_TOPOLOGY_PAGES,
  getTotalAlgebraicTopologyDemos,
} from '@/lib/algebraic-topology-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { AlgebraicTopologyIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Algebraic Topology | MathAtlas',
  description:
    'Interactive exploration of Algebraic Topology — from simplicial complexes to homology, cohomology, covering spaces, and the Hopf fibration. Learn through stunning visualizations and hands-on demos.',
  keywords: [
    'algebraic topology',
    'homology',
    'cohomology',
    'simplicial complex',
    'covering spaces',
    'Hopf fibration',
    'chain complex',
    'persistent homology',
    'mathematics education',
  ],
  openGraph: {
    title: 'Algebraic Topology - Interactive Learning',
    description:
      `Explore Algebraic Topology through ${moduleCountsText('algebraic-topology')}. From simplicial complexes to the Hopf fibration.`,
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Algebraic Topology - Interactive Learning',
    description:
      'Master Algebraic Topology through visualization: homology, cohomology, covering spaces, and more.',
  },
};

export default function AlgebraicTopologyOverview() {
  const totalDemos = getTotalAlgebraicTopologyDemos();

  return (
    <ModuleOverviewLayout
      name="Algebraic Topology"
      route="/algebraic-topology"
      accentColor="rose"
      icon={<AlgebraicTopologyIcon size={64} />}
      pages={ALGEBRAIC_TOPOLOGY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Turn geometric questions into algebraic ones through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for the foundational continuity and homeomorphism theory these invariants refine,{' '}
        <Link href="/tda" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Topological Data Analysis
        </Link>
        {' '}for persistent homology applied to high-dimensional point clouds, and{' '}
        <Link href="/category-theory" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Category Theory
        </Link>
        {' '}for the functors that turn topology into algebra.
      </p>
    </ModuleOverviewLayout>
  );
}
