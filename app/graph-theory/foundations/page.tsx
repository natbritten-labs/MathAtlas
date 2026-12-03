import type { Metadata } from 'next';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { InteractiveGraphBuilder } from '@/components/GraphTheory/InteractiveGraphBuilder';
import { GraphTerminologyExplorer } from '@/components/GraphTheory/GraphTerminologyExplorer';
import { DirectedVsUndirected } from '@/components/GraphTheory/DirectedVsUndirected';
import { AdjacencyMatrixDemo } from '@/components/GraphTheory/AdjacencyMatrixDemo';

export const metadata: Metadata = {
  title: 'Graph Foundations | Graph Theory',
  description:
    'Learn the fundamentals of graph theory through interactive demos: vertices, edges, notation, and graph representations.',
};

export default function GraphFoundationsPage() {
  return (
    <GraphTheoryPageLayout slug="foundations">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Language of Connections
        </h2>
        <p className="text-foreground/80">
          A graph is just dots joined by lines, yet the same idea maps friendships, roads,
          molecules, and the internet. Start by building a few of your own.
        </p>
      </section>

      {/* Demo 1: Interactive Graph Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Interactive Graph Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the canvas to add vertices, then drag from one vertex to another to draw an edge.
          Switch to Delete Mode to remove a vertex and its edges, and watch the V and E counts
          change.
        </p>
        <InteractiveGraphBuilder />
        <DeepDive title="Interactive Graph Builder" accentColor="teal">
          <p>
            A <strong>graph</strong> is one of the most versatile structures in mathematics and
            computer science. At its core, a graph is simply a collection of{' '}
            <strong>vertices</strong> (also called nodes) connected by <strong>edges</strong> (also
            called links). This simple idea models an incredible variety of real-world systems --
            social networks, road maps, molecular structures, and the internet itself.
          </p>
          <p>
            A graph is written as G = (V, E) where V is the set of vertices and E is the set of
            edges. This compact notation captures every relationship in the structure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Graph Terminology Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Graph Terminology Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover over vertices and edges to see their names. Notice which neighbors and incident
          edges light up, and check that each degree matches the edges touching that vertex.
        </p>
        <GraphTerminologyExplorer />
        <DeepDive title="Graph Terminology Explorer" accentColor="teal">
          <p>
            The degree of a vertex counts its incident edges. Neighbors are vertices connected by an
            edge, and adjacent vertices share an edge. These terms form the basic vocabulary of
            graph theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Directed vs Undirected */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Directed vs Undirected Graphs
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a vertex, then another, to add an edge to either graph. Compare the two: the
          directed graph counts in-degree and out-degree separately.
        </p>
        <DirectedVsUndirected />
        <DeepDive title="Directed vs Undirected Graphs" accentColor="teal">
          <p>
            Graphs can be undirected (edges have no direction, like friendships) or directed (edges
            point from source to target, like web links). In undirected graphs each vertex has one
            degree, while directed graphs split this into in-degree (edges arriving) and out-degree
            (edges leaving). The choice of directed vs undirected depends on whether the
            relationship you are modeling is symmetric.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Adjacency Matrix */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Adjacency Matrix Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click cells of the matrix to toggle edges and watch the graph redraw. Notice that each
          click fills a mirror-image pair of cells.
        </p>
        <AdjacencyMatrixDemo />
        <DeepDive title="Adjacency Matrix Visualizer" accentColor="teal">
          <p>
            An adjacency matrix represents a graph as a 2D array. Adjacency matrices are ideal for
            dense graphs and O(1) edge lookups. For undirected graphs the matrix is symmetric.
            Matrix powers reveal walk counts between vertices, connecting graph theory to linear
            algebra.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A graph G = (V, E) is a set of vertices plus the edges joining them.</li>
          <li>The degree of a vertex counts its incident edges.</li>
          <li>Directed edges split degree into in-degree and out-degree.</li>
          <li>An adjacency matrix stores a graph as a V x V grid of 0s and 1s.</li>
        </ul>
      </section>
    </GraphTheoryPageLayout>
  );
}
