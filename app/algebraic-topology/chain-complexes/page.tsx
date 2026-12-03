'use client';

import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BoundaryOperatorVisualizer } from '@/components/AlgebraicTopology/ChainComplexes/BoundaryOperatorVisualizer';
import { ChainComplexDiagram } from '@/components/AlgebraicTopology/ChainComplexes/ChainComplexDiagram';
import { MatrixReductionStepper } from '@/components/AlgebraicTopology/ChainComplexes/MatrixReductionStepper';

export default function ChainComplexesPage() {
  return (
    <AlgebraicTopologyPageLayout slug="chain-complexes">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Engine of Homology
        </h2>
        <p className="text-foreground/80">
          Take the boundary of a triangle, then the boundary of that, and everything cancels.
          That one fact, <strong>&part;&sup2; = 0</strong>, is the engine that makes homology
          work.
        </p>
      </section>

      {/* Demo 1: Boundary Operator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Boundary Operator
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any vertex, edge, or triangle to see its boundary with alternating signs. Then
          click <strong>&ldquo;Apply &part; twice&rdquo;</strong> and watch the terms cancel in
          pairs.
        </p>
        <BoundaryOperatorVisualizer />
        <DeepDive title="The Boundary Operator" accentColor="rose">
          <p>
            The <strong>boundary operator</strong> &part; maps each simplex to its boundary:
            a triangle maps to the sum of its three edges (with signs), an edge maps to the
            difference of its endpoints. The remarkable identity <strong>&part;&sup2; = 0</strong>
            &mdash; the boundary of a boundary is always zero &mdash; is the algebraic engine
            that makes homology possible.
          </p>
          <p>
            A <strong>chain complex</strong> packages these boundary maps into a sequence of
            vector spaces connected by linear maps. Homology lives in the gap between cycles
            (things with zero boundary) and boundaries (things that are the boundary of something).
          </p>
          <p>
            <strong>Key insight:</strong> The sign alternation in the boundary formula is
            not arbitrary &mdash; it is precisely what makes &part;&sup2; = 0 work. Each
            vertex appears in two boundary terms with opposite signs, so they cancel. This
            algebraic miracle is the foundation of homology theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Chain Complex Diagram */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Chain Complex Diagram
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a space and switch between the views. <strong>Ker / Im</strong> shows which
          chains are cycles and which are boundaries; <strong>Homology</strong> shows what is
          left over.
        </p>
        <ChainComplexDiagram />
        <DeepDive title="Chain Complex Diagram" accentColor="rose">
          <p>
            A chain complex is a sequence of groups connected by boundary maps:
            &hellip; &rarr; C₂ &rarr; C₁ &rarr; C₀ &rarr; 0. Toggle to
            <strong> kernel/image</strong> view to see which elements are cycles (ker &part;)
            and which are boundaries (im &part;). Homology is the quotient: cycles modulo boundaries.
          </p>
          <p>
            <strong>Key insight:</strong> Since &part;&sup2; = 0, every boundary is
            automatically a cycle (im &part; &sube; ker &part;). The homology group
            H&#8342; = ker &part;&#8342; / im &part;&#8342;&#8330;&sup1; measures how many
            cycles are <em>not</em> boundaries &mdash; these are the &ldquo;holes.&rdquo;
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Matrix Reduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Smith Normal Form
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a boundary matrix and step through the row and column operations until it is
          diagonal. Zero entries give free ℤ summands; watch for the 2 in RP&sup2;, which
          gives torsion ℤ/2ℤ.
        </p>
        <MatrixReductionStepper />
        <DeepDive title="Smith Normal Form" accentColor="rose">
          <p>
            The boundary operator can be written as a matrix. Reducing it to <strong>Smith
            normal form</strong> (the integer analogue of row echelon form) reveals the
            homology groups directly: zero diagonal entries correspond to free generators
            (ℤ), while nonzero entries reveal torsion (ℤ/nℤ).
          </p>
          <p>
            <strong>Key insight:</strong> Smith normal form is the computational backbone
            of homology. The diagonal entry &ldquo;2&rdquo; in RP&sup2;&apos;s boundary matrix
            means a cycle wraps around twice before bounding &mdash; giving the torsion
            group ℤ/2ℤ in H₁(RP&sup2;).
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The boundary operator &part; sends each simplex to a signed sum of its faces.</li>
          <li>&part;&sup2; = 0: the boundary of a boundary is always zero.</li>
          <li>A chain complex strings the chain groups together with boundary maps.</li>
          <li>Smith normal form reads off homology from a boundary matrix, torsion included.</li>
        </ul>
      </section>
    </AlgebraicTopologyPageLayout>
  );
}
