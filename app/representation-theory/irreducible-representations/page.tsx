'use client';

import { RepresentationTheoryPageLayout } from '@/components/RepresentationTheory/RepresentationTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SymmetryActionDemo } from '@/components/RepresentationTheory/IrreducibleReps/SymmetryActionDemo';
import { IrrepDecompositionVisualDemo } from '@/components/RepresentationTheory/IrreducibleReps/IrrepDecompositionVisualDemo';
import { RepresentationMatrixDemo } from '@/components/RepresentationTheory/IrreducibleReps/RepresentationMatrixDemo';

export default function IrreducibleRepresentationsPage() {
  return (
    <RepresentationTheoryPageLayout slug="irreducible-representations">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Irreducible Representations
        </h2>
        <p className="text-foreground/80">
          Irreducible representations are the atoms of the subject: every representation breaks into
          them, the way integers break into primes. Here you can watch a few of them act.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Symmetry Actions and Matrix Representations
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a representation &mdash; trivial, sign, or standard &mdash; then apply an element of
          S<sub>3</sub> to the triangle and watch its matrix. Only the 2D standard representation shows the
          triangle&apos;s real geometry. The matrices use ordinary x–y coordinates with y pointing up,
          so the 120° rotation (123) turns the triangle and the arrows anticlockwise.
        </p>
        <SymmetryActionDemo />
        <DeepDive title="Irreducible Representations" accentColor="rose">
          <p>
            A representation is <strong>irreducible</strong> if it has no proper, nonzero
            invariant subspaces. Irreducibles are the atoms of representation theory -- every
            representation decomposes uniquely into a direct sum of irreducibles, just as every
            integer factors uniquely into primes.
          </p>
          <p>
            In this lesson, you will see groups act on geometric objects through their irreducible
            representations, watching how abstract algebra becomes concrete linear algebra.
          </p>
          <p>
            Watch S<sub>3</sub> (the symmetric group on 3 elements) act on a triangle. On the left, see the
            geometric action permuting vertices. On the right, see the corresponding matrix in
            each of the three irreducible representations: trivial (dim 1), sign (dim 1), and
            standard (dim 2).
          </p>
          <p>
            <strong>Key insight:</strong> The standard representation captures the &quot;interesting&quot;
            part of how S<sub>3</sub> acts -- it strips away the trivial action (everything fixed) and reveals
            the genuine 2-dimensional symmetry of the triangle.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          D4 Acting on the Square
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the eight symmetries of the square and watch its 2&times;2 matrix update.
          Rotations have determinant 1; reflections have determinant -1.
        </p>
        <RepresentationMatrixDemo />
        <DeepDive title="D4 Acting on the Square" accentColor="rose">
          <p>
            The dihedral group D4 has 8 elements: 4 rotations and 4 reflections. Its standard
            2D representation sends rotations to rotation matrices (det = 1) and reflections to
            reflection matrices (det = -1). Watch the square transform and see the corresponding
            matrix update.
          </p>
          <p>
            <strong>Key insight:</strong> The determinant distinguishes rotations from reflections,
            while the trace (character) separates the rotation classes. They don&apos;t determine the
            conjugacy class completely — both reflection classes share determinant -1 and trace 0.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Decomposition into Irreducibles
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Decompose into Irreducibles and watch the regular representation split into blocks.
          Each irreducible appears as many times as its dimension.
        </p>
        <IrrepDecompositionVisualDemo />
        <DeepDive title="Decomposition into Irreducibles" accentColor="rose">
          <p>
            The regular representation (where G acts on the vector space with basis indexed by G
            itself) contains every irreducible representation, each appearing with multiplicity
            equal to its dimension. Click to animate the decomposition.
          </p>
          <p>
            <strong>Key insight:</strong> The regular representation is the &quot;universal&quot;
            representation. Maschke&apos;s theorem guarantees it splits into irreducibles, and
            character orthogonality shows each irreducible appears with multiplicity equal to
            its dimension — the finite-group analogue of the Peter-Weyl theorem for compact groups.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Irreducible</strong> -- no proper invariant subspaces; the &quot;atoms&quot; of representation theory</li>
          <li><strong>Complete reducibility</strong> -- over C, every representation is a direct sum of irreducibles (Maschke)</li>
          <li><strong>Character = trace</strong> -- the trace of the matrix representation uniquely identifies the irreducible</li>
          <li><strong>Regular representation</strong> -- contains every irreducible with multiplicity = dimension</li>
        </ul>
      </section>
    </RepresentationTheoryPageLayout>
  );
}
