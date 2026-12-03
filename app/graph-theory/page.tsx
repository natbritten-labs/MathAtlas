import Link from 'next/link';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import {
  GRAPH_THEORY_PAGES,
  getTotalGraphTheoryDemos,
} from '@/lib/graph-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GraphTheoryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Graph Theory | MathAtlas',
  description:
    'Interactive exploration of Graph Theory - from vertices and edges to network flow and spectral methods. Learn through stunning visualizations and hands-on graph manipulation.',
  keywords: [
    'graph theory',
    'networks',
    'vertices',
    'edges',
    'shortest path',
    'graph coloring',
    'planar graphs',
    'mathematics education',
  ],
  openGraph: {
    title: 'Graph Theory - Interactive Learning',
    description:
      `Explore Graph Theory through ${moduleCountsText('graph-theory')}. From basic graphs to spectral methods.`,
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Graph Theory - Interactive Learning',
    description:
      'Master Graph Theory through interactive visualization: paths, trees, coloring, and network flow.',
  },
};

export default function GraphTheoryOverview() {
  const totalDemos = getTotalGraphTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Graph Theory"
      route="/graph-theory"
      accentColor="teal"
      icon={<GraphTheoryIcon size={64} />}
      pages={GRAPH_THEORY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Discover the mathematics of connections and networks through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/combinatorics" className="text-orange-600 dark:text-orange-400 hover:underline">
          Combinatorics
        </Link>
        {' '}for counting problems and extremal results on graphs,{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for adjacency-matrix eigenvalues and spectral graph theory, and{' '}
        <Link href="/algorithms" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Algorithms
        </Link>
        {' '}for shortest paths, flows, and traversal as core building blocks.
      </p>
    </ModuleOverviewLayout>
  );
}
