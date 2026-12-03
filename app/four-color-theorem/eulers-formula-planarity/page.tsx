'use client';

import { FourColorTheoremPageLayout } from '@/components/FourColorTheorem/FourColorTheoremPageLayout';
import { EulerFormulaCalculator } from '@/components/FourColorTheorem/EulersFormulaPlanarity/EulerFormulaCalculator';
import { KuratowskiSubgraphFinder } from '@/components/FourColorTheorem/EulersFormulaPlanarity/KuratowskiSubgraphFinder';
import { MaxEdgeBoundDemo } from '@/components/FourColorTheorem/EulersFormulaPlanarity/MaxEdgeBoundDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function EulersFormulaPlanarityPage() {
  return (
    <FourColorTheoremPageLayout slug="eulers-formula-planarity">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Euler&apos;s Formula &amp; Planarity
        </h2>
        <p className="text-foreground/80">
          Count the vertices, edges, and faces of any flat drawing and one number never
          changes. That single rule limits how crowded a planar graph can get.
        </p>
      </section>

      {/* Demo 1: Euler's Formula in Action */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Euler&apos;s Formula in Action
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the graphs and check that V - E + F comes out to 2 every time.
          Press Show Faces to see which regions count, including the outer one.
        </p>
        <EulerFormulaCalculator />
        <DeepDive title="Euler&apos;s Formula in Action" accentColor="blue">
          <p>
            Euler&apos;s formula V - E + F = 2 is one of the most fundamental results
            about planar graphs. It tells us that for any connected planar graph, the
            number of vertices minus the number of edges plus the number of faces
            (including the unbounded outer face) always equals 2. This elegant identity
            constrains how complex a planar graph can be and gives us powerful tools to
            prove the four color theorem.
          </p>
          <p>
            From Euler&apos;s formula we can derive tight bounds on the number of edges
            a planar graph can have, characterize which graphs are planar by their
            forbidden subgraphs, and ultimately show that every planar graph must
            contain a vertex of low degree -- the key structural fact that makes
            coloring arguments work.
          </p>
          <p>
            <strong>Key insight:</strong> For any connected planar graph, V - E + F = 2.
            This identity constrains the structure of planar graphs and is the
            foundation for proving results like the five color theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Forbidden Subgraphs */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Forbidden Subgraphs
        </h2>
        <p className="text-foreground/80 mb-4">
          For each graph, decide Planar or not, then move on with Next. Look for a hidden
          copy of K5 or K3,3 -- finding one means the graph can never lie flat.
        </p>
        <KuratowskiSubgraphFinder />
        <DeepDive title="Forbidden Subgraphs" accentColor="blue">
          <p>
            Not every graph can be drawn in the plane without crossings.
            Kuratowski&apos;s theorem gives a complete characterization: a graph is
            planar if and only if it contains no subdivision of K5 or K3,3.
          </p>
          <p>
            <strong>Key insight:</strong> Kuratowski&apos;s theorem says a graph is
            planar if and only if it contains no subdivision of K5 or K3,3. These are
            the two &quot;minimal&quot; non-planar graphs.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: The Edge Bound */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Edge Bound
        </h2>
        <p className="text-foreground/80 mb-4">
          Click one vertex and then another to add an edge, and watch the count climb
          toward the 3V - 6 limit. Turn on Triangle-Free to see the tighter 2V - 4 limit.
        </p>
        <MaxEdgeBoundDemo />
        <DeepDive title="The Edge Bound" accentColor="blue">
          <p>
            Euler&apos;s formula directly implies that a planar graph cannot have too
            many edges. For a planar graph with V vertices, there can be at most 3V - 6
            edges (or 2V - 4 if the graph is triangle-free).
          </p>
          <p>
            <strong>Key insight:</strong> A planar graph on V vertices has at most 3V -
            6 edges. This means planar graphs are sparse -- they cannot have too many
            connections, which is why they can always be colored with few colors.
          </p>
          <p>
            <strong>Planar graphs have at most 3V - 6 edges</strong> -- they are
            &quot;sparse&quot; compared to general graphs, which can have up to V(V-1)/2
            edges.
          </p>
          <p>
            <strong>This sparsity guarantees every planar graph has a vertex of degree
            at most 5</strong>, a crucial fact for coloring proofs -- it means we can
            always find a vertex to remove during an inductive argument.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>V - E + F = 2</strong> for every connected planar graph
          </li>
          <li>
            <strong>Kuratowski&apos;s theorem:</strong> a graph is planar exactly when
            it hides no K5 or K3,3
          </li>
          <li>
            <strong>Planar graphs are sparse:</strong> at most 3V - 6 edges
          </li>
          <li>
            <strong>So every planar graph has a vertex of degree at most 5</strong> 
          </li>
        </ul>
      </section>
    </FourColorTheoremPageLayout>
  );
}
