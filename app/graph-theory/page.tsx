import type { Metadata } from 'next';
import { GraphTheoryRoom } from '@/components/GraphTheory/Room/GraphTheoryRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GraphTheoryIcon } from '@/components/shared/ModuleIcons';
import { GRAPH_THEORY_PAGES } from '@/lib/graph-theory-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('graph-theory'),
  description:
    'Untangle a graph, race round a tour, hear a network ring, grow a giant from chance and close the bridges of Venice: graph theory you can take hold of.',
  keywords: [
    'graph theory',
    'networks',
    'vertices and edges',
    'trees',
    'spanning trees',
    'Euler path',
    'seven bridges of Königsberg',
    'travelling salesman problem',
    'knight’s tour',
    'shortest path',
    'matching',
    'Hall’s theorem',
    'maximum flow',
    'minimum cut',
    'planar graphs',
    'Kuratowski’s theorem',
    'crossing number',
    'circle packing',
    'graph coloring',
    'chromatic polynomial',
    'graphs on a torus',
    'graph minors',
    'treewidth',
    'graph isomorphism',
    'spectral graph theory',
    'expander graphs',
    'random walks',
    'random graphs',
    'giant component',
    'small-world networks',
    'scale-free networks',
    'betweenness',
    'percolation',
    'epidemic threshold',
  ],
  ...moduleShareMetadata('graph-theory'),
};

export default function GraphTheoryOverview() {
  return (
    <ModuleOverviewLayout
      name="Graph Theory"
      route="/graph-theory"
      accentColor="teal"
      icon={<GraphTheoryIcon size={64} />}
      pages={GRAPH_THEORY_PAGES}
      room={<GraphTheoryRoom />}
    >
      <p className="text-lg text-foreground/80">
        Take away the distances, the angles and the names, and keep only who is connected to whom. What is left is a graph, and it still knows a great deal. In{' '}
        <strong>{demoCount(getModule('graph-theory'))} interactive demonstrations</strong> you can pull a tangle apart or get a proof that it is impossible, walk the bridges of Königsberg, draw seven countries that all touch on a torus, corner a
        robber, pluck a graph and hear its notes, and watch a hundred thousand vertices join up into one giant. Three real networks are here as well: the airports of the world, the nerve cells of a worm, and the streets of Venice.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for counting,{' '}
        <ModuleLink href="/algorithms">Algorithms</ModuleLink> for finding ways through networks step by step,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for eigenvalues and vectors,{' '}
        <ModuleLink href="/four-color-theorem">The Four Color Theorem</ModuleLink> for the most famous question about maps,{' '}
        <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for the order that no large graph avoids,{' '}
        <ModuleLink href="/convexity-and-polytopes">Convexity and Polytopes</ModuleLink> for the solids whose corners and edges form graphs,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink> for surfaces, and{' '}
        <ModuleLink href="/probability">Probability</ModuleLink> for random walks and chance.
      </p>
    </ModuleOverviewLayout>
  );
}
