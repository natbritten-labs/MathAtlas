import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { AlgorithmsIcon } from '@/components/shared/ModuleIcons';
import { ALGORITHMS_PAGES } from '@/lib/algorithms-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Algorithms | MathAtlas',
  description:
    'What is an algorithm, how do we know it is correct, and how fast is it? Run Euclid’s algorithm, binary search, sorting, graph search, Dijkstra, A*, Kruskal, Huffman coding, dynamic programming, KMP and the FFT step by step on input you control, with every operation counted live.',
  keywords: [
    'algorithms',
    'big O notation',
    'Euclid’s algorithm',
    'loop invariant',
    'binary search',
    'insertion sort',
    'merge sort',
    'quicksort',
    'master theorem',
    'sorting lower bound',
    'radix sort',
    'breadth-first search',
    'depth-first search',
    'topological sort',
    'Dijkstra’s algorithm',
    'A* search',
    'Bellman–Ford',
    'minimum spanning tree',
    'Kruskal’s algorithm',
    'Prim’s algorithm',
    'greedy algorithms',
    'Huffman coding',
    'dynamic programming',
    'edit distance',
    'knapsack problem',
    'Knuth–Morris–Pratt',
    'Rabin–Karp',
    'Karatsuba multiplication',
    'fast Fourier transform',
    'travelling salesman problem',
    'data structures',
  ],
  ...moduleShareMetadata('algorithms'),
};

export default function AlgorithmsOverview() {
  return (
    <ModuleOverviewLayout
      name="Algorithms"
      route="/algorithms"
      accentColor="indigo"
      icon={<AlgorithmsIcon size={64} />}
      pages={ALGORITHMS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        An algorithm is a recipe precise enough for a machine: fixed steps that always finish with the right answer. This module asks how we know a recipe is right and how we
        measure how fast it is, and answers by running the algorithms. Across <strong>{demoCount(getModule('algorithms'))} interactive demonstrations</strong>, Euclid’s
        algorithm, binary search, the classic sorts, breadth-first search, Dijkstra, Kruskal, Huffman coding, edit distance, Knuth–Morris–Pratt and the fast Fourier transform run
        step by step on input you choose, with every comparison counted and plotted against the growth the theory predicts. You will see big-O appear in measured counts, merge sort
        overtake insertion sort, a greedy rule fail, a table of subproblems replace an exponential search, and the travelling salesman defeat brute force. The last lessons cover
        data structures: monoids, Catalan numbers, probabilistic structures, amortised analysis, union–find and advanced trees.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for the graphs these algorithms search,{' '}
        <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for counting the cases they must handle,{' '}
        <ModuleLink href="/optimization">Optimization</ModuleLink> for continuous problems and linear programming,{' '}
        <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for classifying problems by cost,{' '}
        <ModuleLink href="/p-versus-np">P versus NP</ModuleLink> for why some problems seem to have no fast algorithm,{' '}
        <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for what can be computed at all,{' '}
        <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for the caches and pipelines that real running times depend on,{' '}
        <ModuleLink href="/information-theory">Information Theory</ModuleLink> for entropy and compression, and{' '}
        <ModuleLink href="/fourier">Fourier</ModuleLink> for the transform behind fast multiplication.
      </p>
    </ModuleOverviewLayout>
  );
}
