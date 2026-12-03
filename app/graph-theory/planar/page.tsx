import type { Metadata } from 'next';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PlanarityTester } from '@/components/GraphTheory/PlanarityTester';
import { EulerFormulaDemo } from '@/components/GraphTheory/EulerFormulaDemo';
import { KuratowskiTheorem } from '@/components/GraphTheory/KuratowskiTheorem';
import { FacesExplorer } from '@/components/GraphTheory/FacesExplorer';

export const metadata: Metadata = {
  title: 'Planar Graphs | Graph Theory',
  description:
    'Explore planar graphs through interactive demos: planarity testing, Euler\'s formula V-E+F=2, Kuratowski\'s theorem, and face exploration.',
};

export default function PlanarPage() {
  return (
    <GraphTheoryPageLayout slug="planar">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Planar Graphs
        </h2>
        <p className="text-foreground/80">
          Can you draw a graph so that no two edges cross? Most small graphs untangle with a little
          dragging, but two famous ones never will.
        </p>
      </section>

      {/* Demo 1: Planarity Tester */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Planarity Tester
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a graph and drag its vertices to remove every crossing. K4 and the cube untangle; K5
          and K3,3 never do.
        </p>
        <PlanarityTester />
        <DeepDive title="Planarity Tester" accentColor="teal">
          <p>
            A <strong>planar graph</strong> is one that can be drawn in the plane without any edges
            crossing. This property has deep consequences: Euler&apos;s formula relates vertices,
            edges, and faces in any planar embedding, and Kuratowski&apos;s theorem characterizes
            exactly which graphs are non-planar.
          </p>
          <p>
            Planarity matters in circuit board layout, geographic information systems, and the proof
            of the Four Color Theorem. Understanding the structure of planar embeddings --
            especially faces and their relationship to edges -- provides powerful tools for
            reasoning about graphs.
          </p>
          <p>
            Planar graphs like K4 can always be rearranged to eliminate crossings, while non-planar
            graphs like K5 and K3,3 will always have at least one crossing. Planarity is a
            topological property of the graph, not a property of any particular drawing. A graph is
            planar if there exists some arrangement of its vertices that avoids all crossings.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Euler's Formula */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Euler&apos;s Formula Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click empty space to add a vertex, click two vertices to toggle an edge, and right-click
          to remove a vertex. Watch V - E + F stay at 2 while the graph stays connected.
        </p>
        <EulerFormulaDemo />
        <DeepDive title="Euler's Formula Explorer" accentColor="teal">
          <p>
            For any connected planar graph, V - E + F = 2, where V is vertices, E is edges, and F is
            faces (including the outer unbounded face). Euler&apos;s formula, discovered in 1752, is
            one of the most elegant results in combinatorics. It can be used to prove that K5 and
            K3,3 are non-planar, and it generalizes to higher-dimensional polytopes.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Kuratowski's Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Kuratowski&apos;s Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between K5 and K3,3 and drag their vertices to try for a crossing-free drawing. At
          least one crossing always remains.
        </p>
        <KuratowskiTheorem />
        <DeepDive title="Kuratowski's Theorem" accentColor="teal">
          <p>
            A graph is planar if and only if it contains no subdivision of K5 or K3,3.
            Kuratowski&apos;s theorem (1930) gives a complete characterization: K5 and K3,3 are the
            only two &quot;forbidden subgraphs&quot; for planarity. Any non-planar graph contains
            one of them as a subdivision.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Faces Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Faces Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the colored regions to see each face&apos;s boundary vertices and degree. Check that
          the face degrees add up to 2|E|.
        </p>
        <FacesExplorer />
        <DeepDive title="Faces Explorer" accentColor="teal">
          <p>
            A planar embedding divides the plane into regions called faces, including one unbounded
            outer face. Every planar graph has exactly one unbounded outer face. The face
            handshaking lemma -- the sum of face degrees equals 2|E| -- mirrors the vertex
            handshaking lemma and is key to many proofs involving planar graphs.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A graph is planar if some drawing of it has no crossings.</li>
          <li>V - E + F = 2 for every connected planar graph.</li>
          <li>A graph is planar exactly when it has no subdivision of K5 or K3,3.</li>
          <li>The face degrees of a planar embedding add up to 2|E|.</li>
        </ul>
      </section>
    </GraphTheoryPageLayout>
  );
}
