import Link from 'next/link';
import type { Metadata } from 'next';
import {
  GRAPH_THEORY_PAGES,
  getTotalGraphTheoryDemos,
} from '@/lib/graph-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GraphTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('graph-theory'),
  description:
    'Find a route through a network, color a map and send flow across a graph. See how paths, cycles and trees shape the solutions.',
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
  ...moduleShareMetadata('graph-theory'),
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
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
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
