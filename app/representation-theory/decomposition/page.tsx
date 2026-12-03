'use client';

import { RepresentationTheoryPageLayout } from '@/components/RepresentationTheory/RepresentationTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RegularRepDecompositionDemo } from '@/components/RepresentationTheory/Decomposition/RegularRepDecompositionDemo';
import { IrrepDecompositionVisualDemo } from '@/components/RepresentationTheory/IrreducibleReps/IrrepDecompositionVisualDemo';
import { DimensionFormulaDemo } from '@/components/RepresentationTheory/CharacterTables/DimensionFormulaDemo';

export default function DecompositionPage() {
  return (
    <RepresentationTheoryPageLayout slug="decomposition">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Representation Decomposition
        </h2>
        <p className="text-foreground/80">
          Every representation of a finite group breaks uniquely into irreducible pieces. Here you
          find the pieces, watch them separate, and check the count.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Decomposition Algorithm
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group and a representation to decompose. Each multiplicity comes from one inner
          product of characters, and it always lands on a whole number.
        </p>
        <RegularRepDecompositionDemo />
        <DeepDive title="Representation Decomposition" accentColor="rose">
          <p>
            <strong>Maschke&apos;s theorem</strong> guarantees that every representation of a finite
            group over C decomposes as a direct sum of irreducible representations, and this
            decomposition is unique (up to ordering). The multiplicity of each irreducible can be
            computed using the character inner product formula.
          </p>
          <p>
            This page brings together all the tools: character tables, inner products, and the
            dimension formula, applied to decompose concrete representations.
          </p>
          <p>
            Given a representation with known character values, compute the multiplicity of each
            irreducible by taking inner products. Select a group and a representation to decompose.
          </p>
          <p>
            <strong>Key insight:</strong> The decomposition formula m<sub>i</sub> = (1/|G|) sum |C| χ(g) χ<sub>i</sub>(g)
            works because the irreducible characters form an orthonormal basis for the space of class
            functions. Decomposition is just an orthogonal projection!
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Visual Block Decomposition
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Decompose into Irreducibles and watch the regular representation&apos;s big matrix
          split into blocks along the diagonal. Each block appears as many times as its dimension.
        </p>
        <IrrepDecompositionVisualDemo />
        <DeepDive title="Visual Block Decomposition" accentColor="rose">
          <p>
            Watch the regular representation (a big matrix) split into irreducible blocks along
            the diagonal. Each block appears with multiplicity equal to its dimension.
          </p>
          <p>
            <strong>Key insight:</strong> After a suitable change of basis, every representation
            matrix becomes block-diagonal, with each block being an irreducible representation.
            The decomposition is basis-independent -- only the multiplicities matter.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Dimension Constraints
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group and check that the squares of its irreducible dimensions add up to its order.
        </p>
        <DimensionFormulaDemo />
        <DeepDive title="Dimension Constraints" accentColor="rose">
          <p>
            The dimension of the original representation must equal the sum of dimensions of the
            irreducible components (with multiplicity). This provides a quick sanity check.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Maschke&apos;s theorem</strong> -- every finite-dimensional rep decomposes into irreducibles (over C)</li>
          <li><strong>Multiplicity formula</strong> -- m<sub>i</sub> = inner product of χ with χ<sub>i</sub></li>
          <li><strong>Block diagonal</strong> -- in the right basis, all matrices are block diagonal</li>
          <li><strong>Regular representation</strong> -- contains every irreducible, each dim(V<sub>i</sub>) times</li>
        </ul>
      </section>
    </RepresentationTheoryPageLayout>
  );
}
