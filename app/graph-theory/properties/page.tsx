import type { Metadata } from 'next';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DegreeCalculator } from '@/components/GraphTheory/DegreeCalculator';
import { HandshakingLemma } from '@/components/GraphTheory/HandshakingLemma';
import { ConnectedComponentsDemo } from '@/components/GraphTheory/ConnectedComponentsDemo';
import { SpecialGraphTypes } from '@/components/GraphTheory/SpecialGraphTypes';

export const metadata: Metadata = {
  title: 'Graph Properties | Graph Theory',
  description:
    'Explore graph properties through interactive demos: vertex degree, the handshaking lemma, connected components, and special graph types.',
};

export default function GraphPropertiesPage() {
  return (
    <GraphTheoryPageLayout slug="properties">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Measuring and Classifying Graphs
        </h2>
        <p className="text-foreground/80">
          Count the edges at every vertex, add the counts up, and a rule appears that never fails. A
          few simple measurements like this sort graphs into families.
        </p>
      </section>

      {/* Demo 1: Degree Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Degree Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a vertex, then another, to add or remove an edge. Watch the degrees and the degree
          sequence update, and try to make every degree equal.
        </p>
        <DegreeCalculator />
        <DeepDive title="Degree Calculator" accentColor="teal">
          <p>
            The degree of a vertex is the number of edges connected to it. The degree sequence
            (sorted list of all degrees) is a basic graph invariant, though non-isomorphic graphs
            can share one. A graph where every vertex has the same degree is called regular -- try
            making all degrees equal to see it happen.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Handshaking Lemma */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Handshaking Lemma
        </h2>
        <p className="text-foreground/80 mb-4">
          Click two vertices to add an edge and watch the degree sum and 2|E| move together. Use
          Remove Edge to undo.
        </p>
        <HandshakingLemma />
        <DeepDive title="The Handshaking Lemma" accentColor="teal">
          <p>
            The Handshaking Lemma states that the sum of all vertex degrees equals twice the number
            of edges. Each edge contributes +1 to the degree of both its endpoints. Since the sum of
            degrees is always even (2|E|), the number of vertices with odd degree must itself be
            even. This simple corollary has surprisingly powerful consequences in combinatorics.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Connected Components */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Connected Components
        </h2>
        <p className="text-foreground/80 mb-4">
          Click two vertices to toggle an edge, then press Find Components to color each connected
          group. Shuffle gives you a new graph.
        </p>
        <ConnectedComponentsDemo />
        <DeepDive title="Connected Components" accentColor="teal">
          <p>
            A graph can have multiple connected components -- groups of vertices where you can reach
            any vertex from any other within the same group. Isolated vertices form their own
            component. BFS or DFS can identify all connected components in O(V + E) time. A graph is
            connected if and only if it has exactly one component.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Special Graph Types */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Special Graph Types
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the graph families and compare their edge counts, regularity, and properties
          in the table.
        </p>
        <SpecialGraphTypes />
        <DeepDive title="Special Graph Types" accentColor="teal">
          <p>
            These fundamental graph families appear everywhere in mathematics and computer science.
            Each has unique structural properties and closed-form edge count formulas. Knowing a
            graph belongs to a named family immediately tells you its edge count, regularity, and
            many algorithmic properties. For example, Kn always has n(n-1)/2 edges and is
            (n-1)-regular.
          </p>
          <p>
            <strong>Special graph types</strong> -- complete (Kn), cycle (Cn), path (Pn), star (Sn),
            and bipartite graphs each have known structural properties
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Degree counts the edges at a vertex.</li>
          <li>Degrees always sum to 2|E|, so odd-degree vertices come in pairs.</li>
          <li>BFS or DFS finds every connected component.</li>
          <li>Named families like Kn come with known edge counts.</li>
        </ul>
      </section>
    </GraphTheoryPageLayout>
  );
}
