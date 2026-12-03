import type { Metadata } from 'next';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { GraphMatricesExplorer } from '@/components/GraphTheory/GraphMatricesExplorer';
import { EigenvalueProperties } from '@/components/GraphTheory/EigenvalueProperties';
import { SpectralClustering } from '@/components/GraphTheory/SpectralClustering';

export const metadata: Metadata = {
  title: 'Spectral Graph Theory | Graph Theory',
  description:
    'Explore spectral graph theory through interactive demos: adjacency and Laplacian matrices, eigenvalues, algebraic connectivity, and spectral clustering.',
};

export default function SpectralPage() {
  return (
    <GraphTheoryPageLayout slug="spectral">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Spectral Graph Theory
        </h2>
        <p className="text-foreground/80">
          Write a graph down as a matrix and its eigenvalues start to talk: they count the pieces,
          measure how tightly the graph holds together, and show where to cut it.
        </p>
      </section>

      {/* Demo 1: Graph Matrices Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Graph Matrices Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a preset, click two vertices to toggle an edge, and switch between the A, D, and L
          tabs. Watch each matrix change with the graph.
        </p>
        <GraphMatricesExplorer />
        <DeepDive title="Graph Matrices Explorer" accentColor="teal">
          <p>
            <strong>Spectral graph theory</strong> studies the relationship between graph structure
            and the eigenvalues of associated matrices. By encoding a graph as a matrix, we can use
            powerful tools from linear algebra to uncover hidden properties.
          </p>
          <p>
            The adjacency, degree, and Laplacian matrices each capture different aspects of a graph.
            Their eigenvalues reveal connectivity, expansion properties, and natural partitions that
            are invisible from the combinatorial perspective alone.
          </p>
          <p>
            Every graph has associated matrices that encode its structure. The adjacency matrix A
            records which vertices are connected, the degree matrix D captures vertex degrees along
            the diagonal, and the Laplacian L = D - A combines both to encode connectivity. All
            three matrices are symmetric for undirected graphs, guaranteeing real eigenvalues
            &mdash; a prerequisite for the spectral analysis that follows.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Eigenvalue Properties */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Eigenvalue Properties
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the preset graphs and watch the Laplacian spectrum. Count the zero
          eigenvalues on the disconnected graph, and compare lambda-2 across the connected ones.
        </p>
        <EigenvalueProperties />
        <DeepDive title="Eigenvalue Properties" accentColor="teal">
          <p>
            The eigenvalues of the Laplacian matrix reveal graph structure. The number of zero
            eigenvalues equals the number of connected components, and the second-smallest
            eigenvalue lambda-2 (algebraic connectivity) tells us how well-connected the graph is. A
            graph is connected if and only if lambda-2 &gt; 0. The larger lambda-2 is, the harder it
            is to disconnect the graph by removing edges &mdash; this is why it is called the
            algebraic connectivity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Spectral Clustering */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Spectral Clustering
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a preset and press Run Clustering. Vertices split by the sign of their Fiedler vector
          entry: negative goes blue, positive goes red.
        </p>
        <SpectralClustering />
        <DeepDive title="Spectral Clustering" accentColor="teal">
          <p>
            Spectral clustering uses the Fiedler vector (eigenvector of lambda-2) to partition
            graphs. Vertices are assigned to clusters based on the sign of their Fiedler vector
            component, naturally minimizing the number of edges cut. The Fiedler vector provides an
            optimal relaxation of the NP-hard minimum bisection problem &mdash; spectral methods
            turn a combinatorial optimization into a linear algebra computation.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A, D, and L = D - A turn a graph into linear algebra.</li>
          <li>The zero eigenvalues of L count the connected components.</li>
          <li>lambda-2 measures how well connected the graph is.</li>
          <li>The signs of the Fiedler vector split a graph into two clusters.</li>
        </ul>
      </section>
    </GraphTheoryPageLayout>
  );
}
