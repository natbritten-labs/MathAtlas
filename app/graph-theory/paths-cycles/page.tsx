import type { Metadata } from 'next';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { EulerianPathFinder } from '@/components/GraphTheory/EulerianPathFinder';
import { HamiltonianPathExplorer } from '@/components/GraphTheory/HamiltonianPathExplorer';
import { DijkstraShortestPath } from '@/components/GraphTheory/DijkstraShortestPath';

export const metadata: Metadata = {
  title: 'Paths & Cycles | Graph Theory',
  description:
    'Explore paths and cycles through interactive demos: Königsberg bridges, Eulerian paths, Hamiltonian paths, and Dijkstra\'s shortest path algorithm.',
};

export default function PathsCyclesPage() {
  return (
    <GraphTheoryPageLayout slug="paths-cycles">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Paths and Cycles
        </h2>
        <p className="text-foreground/80">
          Can you trace every edge of a graph without lifting your pen? Can you visit every vertex
          exactly once? The questions sound alike, but one is easy and the other is famously hard.
        </p>
      </section>

      {/* Demo 1: Eulerian Path Finder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Eulerian Path Finder
        </h2>
        <p className="text-foreground/80 mb-4">
          Click two vertices to toggle an edge, or load an example, then press Find Path. Red
          vertices have odd degree: their count decides whether a path or circuit exists.
        </p>
        <EulerianPathFinder />
        <DeepDive title="Eulerian Path Finder" accentColor="teal">
          <p>
            A <strong>path</strong> is a sequence of vertices connected by edges, while a{' '}
            <strong>cycle</strong> is a path that returns to its starting vertex. These concepts are
            fundamental to graph theory and lead to deep questions about traversing graphs
            efficiently.
          </p>
          <p>
            An Eulerian path visits every edge exactly once. In a connected graph, an Eulerian
            circuit exists when all vertices have even degree. An Eulerian path exists when exactly
            two vertices have odd degree -- those two vertices become the start and end of the path.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Hamiltonian Path Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hamiltonian Path Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click vertices to build a path that visits each one exactly once, then press Run
          Backtracking and watch the search try ordering after ordering.
        </p>
        <HamiltonianPathExplorer />
        <DeepDive title="Hamiltonian Path Explorer" accentColor="teal">
          <p>
            A Hamiltonian path visits every vertex exactly once. Unlike Eulerian paths, no simple
            existence criterion is known. Deciding whether a Hamiltonian path exists is NP-complete.
            The backtracking algorithm must potentially explore an exponential number of orderings,
            making the contrast with the efficiently-solvable Eulerian case especially striking.
          </p>
          <p>
            <strong>Complexity contrast</strong> -- Eulerian path existence is O(V + E) to check,
            while Hamiltonian path existence requires exponential search in the worst case
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Dijkstra's Shortest Path */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Dijkstra&apos;s Shortest Path
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a source and a target vertex, then press Run Dijkstra. Watch it settle the closest
          unvisited vertex at every step.
        </p>
        <DijkstraShortestPath />
        <DeepDive title="Dijkstra's Shortest Path" accentColor="teal">
          <p>
            Dijkstra&apos;s algorithm finds the shortest path between two vertices in a weighted
            graph. It greedily expands from the source, always processing the closest unvisited
            vertex. Dijkstra&apos;s algorithm runs in O(V&sup2;) time with a simple array, or O((V +
            E) log V) with a priority queue. It requires all edge weights to be non-negative.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Eulerian: every edge once; count the odd-degree vertices (0 or 2).</li>
          <li>Hamiltonian: every vertex once; NP-complete, with no simple test.</li>
          <li>Dijkstra finds shortest paths by always settling the closest vertex.</li>
          <li>Checking Eulerian paths is fast; Hamiltonian ones can need exponential search.</li>
        </ul>
      </section>
    </GraphTheoryPageLayout>
  );
}
