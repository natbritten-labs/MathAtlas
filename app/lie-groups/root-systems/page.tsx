'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { A2RootSystem } from '@/components/LieGroups/RootSystems/A2RootSystem';
import { RootSystemGallery } from '@/components/LieGroups/RootSystems/RootSystemGallery';
import { DynkinDiagramBuilder } from '@/components/LieGroups/RootSystems/DynkinDiagramBuilder';
import { DynkinToRootSystem } from '@/components/LieGroups/RootSystems/DynkinToRootSystem';
import { E8RootProjection } from '@/components/LieGroups/RootSystems/E8RootProjection';

export default function RootSystemsPage() {
  return (
    <LieGroupsPageLayout slug="root-systems">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Crystallographic Patterns of Symmetry
        </h2>
        <p className="text-foreground/80">
          A few arrows in a perfectly symmetric star hold the whole structure of a Lie algebra.
          Reflect them, grow them from a diagram, and project the 240 roots of E&#x2088;.
        </p>
      </section>

      {/* Demo 1: A₂ Root System */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The A&#x2082; Root System
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any root to reflect the whole star across the mirror perpendicular to it. Notice that
          every reflection maps the six roots onto themselves.
        </p>
        <A2RootSystem />
        <DeepDive title="Crystallographic Patterns of Symmetry" accentColor="rose">
          <p>
            <strong>Root systems</strong> are finite sets of vectors in a Euclidean space
            that encode the structure of semisimple Lie algebras. They arise from the
            eigenvalues of the adjoint representation — the roots are the &ldquo;weights&rdquo;
            by which the algebra acts on itself. The remarkable fact is that these root
            systems are completely classified: four infinite families (A, B, C, D) and
            five exceptional cases (E&#x2086;, E&#x2087;, E&#x2088;, F&#x2084;, G&#x2082;).
          </p>
        </DeepDive>
        <DeepDive title="The A&#x2082; Root System" accentColor="rose">
          <p>
            The root system of A&#x2082; (= sl(3)) consists of six roots forming a
            regular hexagonal star. Click any root to apply a Weyl reflection — a
            mirror-sweep animation shows how the root system maps to itself under these
            reflections. Positive roots glow rose, negative roots glow blue. The Weyl
            group of A&#x2082; is S&#x2083; (the symmetric group on 3 elements), with
            6 elements.
          </p>
          <p>
            <strong>Key insight:</strong> Root systems have crystallographic symmetry —
            every root reflection maps roots to roots. This rigid constraint is what
            makes the classification possible and forces the angles between roots to
            be 30&deg;, 45&deg;, 60&deg;, 90&deg;, 120&deg;, 135&deg;, or 150&deg;.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Root System Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Root System Gallery &amp; Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Browse the four rank-2 systems, up to the 12-root G&#x2082;. Toggle Weyl chambers, or switch
          to builder mode, place simple roots, and let reflections fill in the rest.
        </p>
        <RootSystemGallery />
        <DeepDive title="Root System Gallery &amp; Builder" accentColor="rose">
          <p>
            Explore all rank-2 root systems: A&#x2081;&times;A&#x2081; (4 roots),
            A&#x2082; (6 roots), B&#x2082; (8 roots), and G&#x2082; (12 roots — the
            double hexagon showpiece). Toggle Weyl chambers to see the fundamental
            domain of the reflection group. In builder mode, place simple roots and
            generate the full system by applying reflections.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Dynkin Diagram Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Dynkin Diagram Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Add nodes and join them with single, double, or triple bonds. The builder checks your
          diagram against the classification as you go; use the presets to see every family.
        </p>
        <DynkinDiagramBuilder />
        <DeepDive title="Dynkin Diagram Builder" accentColor="rose">
          <p>
            <strong>Dynkin diagrams</strong> distill all this information into simple graphs.
            Each node represents a simple root, and edges encode the angles between them.
            The classification of Dynkin diagrams — and hence of simple Lie algebras —
            is one of the most beautiful results in all of mathematics.
          </p>
          <p>
            Build Dynkin diagrams by adding nodes and connecting them with single, double,
            or triple bonds. The system validates your diagram in real time against the
            classification theorem — if it matches a valid type, you&apos;ll see a
            &ldquo;classification complete&rdquo; celebration. Use presets to explore all
            the classical families and exceptional diagrams.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Dynkin → Root System */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          From Dynkin Diagram to Root System
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a diagram and press play: it becomes a Cartan matrix, then simple roots, and then the
          full root system grows outward in waves of reflections.
        </p>
        <DynkinToRootSystem />
        <DeepDive title="From Dynkin Diagram to Root System" accentColor="rose">
          <p>
            Watch the step-by-step process: a Dynkin diagram determines a Cartan matrix,
            which determines the simple roots, which generate the full root system via
            Weyl reflections. Roots &ldquo;grow&rdquo; outward in waves of color like
            crystal formation, revealing the beautiful geometry hidden in the combinatorial
            data of the diagram.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: E₈ Root Projection */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          E&#x2088;: 240 Roots in 8 Dimensions
        </h2>
        <p className="text-foreground/80 mb-4">
          The 240 roots of E&#x2088;, flattened from 8D onto the Coxeter plane, show 30-fold symmetry.
          Turn the two angle sliders to tilt the projection and see other views.
        </p>
        <E8RootProjection />
        <DeepDive title="E&#x2088;: 240 Roots in 8 Dimensions" accentColor="rose">
          <p>
            The exceptional Lie algebra E&#x2088; has 240 roots living in 8-dimensional
            space. By projecting onto a carefully chosen 2D plane (the <em>Coxeter
            projection</em>), the 30-fold symmetry of E&#x2088; is revealed in a stunning
            pattern. Control the projection plane to explore different views of this
            extraordinary object. Rose/coral gradient layers show the depth structure.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Root systems are symmetric sets of vectors that encode semisimple Lie algebras.</li>
          <li>Reflections in the roots form the Weyl group, a finite group that permutes the roots.</li>
          <li>Dynkin diagrams classify simple Lie algebras: four families plus five exceptions.</li>
          <li>E&#x2088; has 240 roots, 30-fold Coxeter symmetry, and ties to string theory.</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
