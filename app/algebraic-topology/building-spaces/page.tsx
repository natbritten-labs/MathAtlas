'use client';

import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SimplicialComplexBuilder } from '@/components/AlgebraicTopology/BuildingSpaces/SimplicialComplexBuilder';
import { CWComplexAttacher } from '@/components/AlgebraicTopology/BuildingSpaces/CWComplexAttacher';
import { EulerCharacteristicExplorer } from '@/components/AlgebraicTopology/BuildingSpaces/EulerCharacteristicExplorer';

export default function BuildingSpacesPage() {
  return (
    <AlgebraicTopologyPageLayout slug="building-spaces">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From Points to Spaces
        </h2>
        <p className="text-foreground/80">
          Build a surface from pieces you can count: points, edges, triangles, and glued-on
          disks. However you cut it up, one number built from those counts never changes.
        </p>
      </section>

      {/* Demo 1: Simplicial Complex Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Simplicial Complex Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to place vertices, join them with edges, and fill in triangles, or load a preset.
          Watch the counts V, E, F and the Euler characteristic &chi; = V &minus; E + F update as
          you build.
        </p>
        <SimplicialComplexBuilder />
        <DeepDive title="Simplicial Complex Builder" accentColor="rose">
          <p>
            Algebraic topology begins by breaking spaces into combinatorial pieces we can
            count and compute with. A <strong>simplicial complex</strong> is built from
            vertices, edges, triangles, and their higher-dimensional analogues. A <strong>CW
            complex</strong> is assembled by gluing disks along their boundaries.
          </p>
          <p>
            Both constructions turn continuous geometry into discrete, algebraic data &mdash;
            the first step toward detecting holes with linear algebra.
          </p>
          <p>
            <strong>Key insight:</strong> The f-vector counts simplices of each dimension.
            While adding more triangles changes V, E, and F individually, the Euler
            characteristic &chi; = V &minus; E + F depends only on the
            topology &mdash; it is the same for every triangulation of the same surface.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: CW Complex Attacher */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          CW Complex Cell Attachment
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a surface and step through its cells: one vertex, then loops, then a disk glued
          along a boundary word. Compare the words: aba&#8315;&sup1;b&#8315;&sup1; makes a torus,
          and aa makes the projective plane RP&sup2;.
        </p>
        <CWComplexAttacher />
        <DeepDive title="CW Complex Cell Attachment" accentColor="rose">
          <p>
            Build a surface by attaching cells one at a time. Start with a single vertex,
            attach loops (1-cells), then glue on a disk (2-cell) along a <strong>boundary
            word</strong>. The boundary word encodes the topology: aba⁻&sup1;b⁻&sup1;
            gives a torus, aa gives RP&sup2;.
          </p>
          <p>
            <strong>Key insight:</strong> CW complexes encode surfaces with very few cells.
            A torus needs just one vertex, two edges, and one face &mdash; far fewer than
            any triangulation. The boundary word tells you exactly how the 2-cell&apos;s
            boundary wraps around the 1-skeleton.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Euler Characteristic Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Euler Characteristic
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a surface and drag the refinement slider: V, E, and F all change, but &chi; stays
          put. Then try the connect sum and check that &chi;(A # B) = &chi;(A) + &chi;(B)
          &minus; 2.
        </p>
        <EulerCharacteristicExplorer />
        <DeepDive title="The Euler Characteristic" accentColor="rose">
          <p>
            The Euler characteristic &chi; = V &minus; E + F is the simplest topological
            invariant. It does not change when you refine or coarsen a triangulation.
          </p>
          <p>
            <strong>Key insight:</strong> For orientable surfaces, &chi; = 2 &minus; 2g
            where g is the genus (number of handles). The Euler characteristic is the
            gateway invariant &mdash; easy to compute, powerful enough to distinguish
            surfaces, and a preview of the richer invariants (homology groups) to come.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Simplicial complexes build spaces from vertices, edges, and triangles.</li>
          <li>CW complexes glue cells along boundary words and need far fewer pieces.</li>
          <li>&chi; = V &minus; E + F is the same for every triangulation of a surface.</li>
          <li>For orientable surfaces, &chi; = 2 &minus; 2g, where g counts the handles.</li>
        </ul>
      </section>
    </AlgebraicTopologyPageLayout>
  );
}
