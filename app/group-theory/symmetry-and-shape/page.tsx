'use client';

import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SymmetryExplorer } from '@/components/GroupTheory/SymmetryAndShape/SymmetryExplorer';
import { DihedralGenerator } from '@/components/GroupTheory/SymmetryAndShape/DihedralGenerator';
import { SymmetryComposition } from '@/components/GroupTheory/SymmetryAndShape/SymmetryComposition';

export default function SymmetryAndShapePage() {
  return (
    <GroupTheoryPageLayout slug="symmetry-and-shape">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Symmetry & Shape
        </h2>
        <p className="text-foreground/80">
          Rotate a square a quarter turn or flip it over, and it looks the same.
          Group theory starts by collecting all such moves and asking how they
          combine.
        </p>
      </section>

      {/* Demo 1: Symmetry Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Symmetry Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a shape, then click the rotation and reflection buttons. Here r
          turns the shape anticlockwise by 360/n degrees and s flips it across
          the vertical axis, and each click applies to the shape as it stands
          now. Watch where each colored vertex lands, and read the result in
          cycle notation below.
        </p>
        <SymmetryExplorer />
        <DeepDive title="Symmetry & Shape" accentColor="teal">
          <p>
            Group theory begins with a simple question: <strong>what symmetries does a shape
            have?</strong> Take a regular polygon -- you can rotate it, reflect it, and the shape
            looks the same. The collection of all such symmetries, together with the rule for
            combining them, forms a <em>group</em>.
          </p>
          <p>
            In this lesson, explore the symmetries of polygons hands-on. You will see that
            every symmetry is a permutation of the vertices, that combining two symmetries
            gives another symmetry, and that just two generators (one rotation and one
            reflection) are enough to produce them all.
          </p>
        </DeepDive>
        <DeepDive title="Symmetry Explorer" accentColor="teal">
          <p>
            Choose a polygon and click symmetry buttons to rotate or reflect it. Watch the
            color-coded vertices move to their new positions. The current state is displayed
            in cycle notation below.
          </p>
          <p>
            <strong>Key insight:</strong> Each symmetry is fully described by where it sends
            each vertex. A rotation sends vertex 0 to vertex 1 to vertex 2, etc. A reflection
            swaps certain pairs. This is exactly a permutation.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Dihedral Generator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Generating All Symmetries
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a polygon and press Step to discover symmetries one at a time
          from one rotation and one reflection, or Discover All to finish. You
          always end with 2n of them.
        </p>
        <DihedralGenerator />
        <DeepDive title="Generating All Symmetries" accentColor="teal">
          <p>
            A regular n-gon has exactly 2n symmetries: n rotations and n reflections. Remarkably,
            all of them can be generated from just <strong>two operations</strong> -- one
            rotation by 360/n degrees and one reflection. Step through the BFS discovery process.
          </p>
          <p>
            <strong>Key insight:</strong> This is the dihedral group D<sub>n</sub>. It has order 2n
            because there are n rotational symmetries and n reflections. Two generators
            suffice to create the entire group through composition.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Symmetry Composition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Composing Symmetries
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a First and a Second symmetry and press Compose. A * B means do
          B first, then A, so the second symmetry is applied first, and the
          result is always another symmetry of the square.
        </p>
        <SymmetryComposition />
        <DeepDive title="Composing Symmetries" accentColor="teal">
          <p>
            Pick two symmetries and watch their composition animate step-by-step on the
            square. First the second symmetry is applied, then the first. The result is
            always another symmetry in the group -- a preview of the closure property.
          </p>
          <p>
            <strong>Key insight:</strong> Composing a rotation with a reflection gives a
            reflection. Composing two reflections gives a rotation. These patterns are
            encoded in the group&apos;s multiplication table.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Symmetries are permutations</strong> -- each symmetry of a polygon is described by where it sends the vertices
          </li>
          <li>
            <strong>The dihedral group D<sub>n</sub></strong> -- a regular n-gon has exactly 2n symmetries (n rotations + n reflections)
          </li>
          <li>
            <strong>Two generators suffice</strong> -- one rotation and one reflection generate all symmetries via composition
          </li>
          <li>
            <strong>Composition is the group operation</strong> -- combining symmetries always yields another symmetry
          </li>
        </ul>
      </section>
    </GroupTheoryPageLayout>
  );
}
