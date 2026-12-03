'use client';

import { RepresentationTheoryPageLayout } from '@/components/RepresentationTheory/RepresentationTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { InteractiveCharacterTableDemo } from '@/components/RepresentationTheory/CharacterTables/InteractiveCharacterTableDemo';
import { CharacterOrthogonalityDemo } from '@/components/RepresentationTheory/CharacterTables/CharacterOrthogonalityDemo';
import { DimensionFormulaDemo } from '@/components/RepresentationTheory/CharacterTables/DimensionFormulaDemo';

export default function CharacterTablesPage() {
  return (
    <RepresentationTheoryPageLayout slug="character-tables">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Character Tables
        </h2>
        <p className="text-foreground/80">
          A character table squeezes everything about a group&apos;s representations into a small
          grid of numbers. Build a few and look for the patterns.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Interactive Character Tables
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group, then hover over rows (irreducibles) and columns (conjugacy classes). Notice
          the table is always square, then press Show Orthogonality Relations to check the rows.
        </p>
        <InteractiveCharacterTableDemo />
        <DeepDive title="Character Tables" accentColor="rose">
          <p>
            A <strong>character</strong> of a representation is the trace of the representing matrix.
            Characters are constant on conjugacy classes, so we can organize them into a compact
            <strong> character table</strong> that completely determines the representation up to
            isomorphism. The character table is the Rosetta Stone of representation theory -- it
            encodes all essential information about a group&apos;s representations in a single matrix.
          </p>
          <p>
            In this lesson, you will build character tables interactively, verify orthogonality
            relations, and see the dimension formula in action.
          </p>
          <p>
            Select a group to see its complete character table. Each row is an irreducible
            representation, each column is a conjugacy class. Hover to highlight rows and columns,
            and verify the dimension formula and orthogonality relations.
          </p>
          <p>
            <strong>Key insight:</strong> The number of irreducible representations always equals
            the number of conjugacy classes. The first column gives the dimension of each irreducible,
            and the sum of squares of dimensions equals the group order.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Character Orthogonality
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose two irreducibles from the menus and watch the class-weighted products add up. Two
          different irreducibles give 0; the same one twice gives 1.
        </p>
        <CharacterOrthogonalityDemo />
        <DeepDive title="Character Orthogonality" accentColor="rose">
          <p>
            The rows of the character table are orthogonal with respect to the inner product
            weighted by conjugacy class sizes. This is a deep fact: different irreducible
            representations are &quot;perpendicular&quot; in a precise sense.
          </p>
          <p>
            <strong>Key insight:</strong> Orthogonality means that you can uniquely decompose
            any representation by taking inner products with each irreducible character -- like
            projecting a vector onto an orthonormal basis.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Dimension Formula
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group and add up the squares of its irreducible dimensions. The total always equals
          the order of the group.
        </p>
        <DimensionFormulaDemo />
        <DeepDive title="The Dimension Formula" accentColor="rose">
          <p>
            The sum of squares of the dimensions of all irreducible representations equals the
            order of the group. This powerful constraint severely limits which character tables
            are possible.
          </p>
          <p>
            <strong>Key insight:</strong> For S<sub>4</sub> (order 24), the only way to write 24 as a sum
            of squares with 5 terms (one for each conjugacy class) is 1 + 1 + 4 + 9 + 9.
            This tells us the dimensions of the irreducibles before we even compute them!
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Characters</strong> -- the trace of representing matrices, constant on conjugacy classes</li>
          <li><strong>Character table</strong> -- rows = irreducible representations, columns = conjugacy classes</li>
          <li><strong>Orthogonality</strong> -- irreducible characters form an orthonormal set under the class function inner product</li>
          <li><strong>Dimension formula</strong> -- sum of dim(V<sub>i</sub>)<sup>2</sup> = |G|, a powerful constraint</li>
        </ul>
      </section>
    </RepresentationTheoryPageLayout>
  );
}
