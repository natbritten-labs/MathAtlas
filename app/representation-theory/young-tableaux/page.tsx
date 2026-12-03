'use client';

import { RepresentationTheoryPageLayout } from '@/components/RepresentationTheory/RepresentationTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { YoungDiagramBuilderDemo } from '@/components/RepresentationTheory/YoungTableaux/YoungDiagramBuilderDemo';
import { StandardTableauxDemo } from '@/components/RepresentationTheory/YoungTableaux/StandardTableauxDemo';
import { PartitionCountDemo } from '@/components/RepresentationTheory/YoungTableaux/PartitionCountDemo';

export default function YoungTableauxPage() {
  return (
    <RepresentationTheoryPageLayout slug="young-tableaux">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Young Tableaux and the Symmetric Group
        </h2>
        <p className="text-foreground/80">
          For the symmetric groups, every irreducible representation can be drawn as a shape made of
          boxes, and counting the ways to fill a shape gives its dimension.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Young Diagrams and the Hook Length Formula
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick S<sub>3</sub>, S<sub>4</sub>, or S<sub>5</sub>, then click a Young diagram to see its hook lengths. Divide n! by their
          product to get the dimension of its irreducible.
        </p>
        <YoungDiagramBuilderDemo />
        <DeepDive title="Young Tableaux and the Symmetric Group" accentColor="rose">
          <p>
            <strong>Young diagrams</strong> are arrangements of boxes into left-justified rows of
            non-increasing length. Each Young diagram corresponds to a partition of n, and (remarkably)
            the partitions of n are in bijection with both the conjugacy classes and the irreducible
            representations of the symmetric group Sn.
          </p>
          <p>
            A <strong>standard Young tableau</strong> is a filling of a Young diagram with the
            numbers 1,...,n such that entries increase along each row and down each column. The
            number of standard tableaux equals the dimension of the corresponding irreducible.
          </p>
          <p>
            Click on a Young diagram to see its hook lengths. The <strong>hook length formula</strong>
            gives the dimension of the corresponding irreducible representation: dim = n! divided
            by the product of all hook lengths.
          </p>
          <p>
            <strong>Key insight:</strong> The hook length at a box is the number of boxes directly
            to its right plus the number directly below it, plus 1 (for the box itself). This simple
            combinatorial quantity determines representation dimensions.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Standard Young Tableaux
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a shape to list all of its standard fillings, and hover over one to see its rows and
          columns increase. The number of fillings is the dimension.
        </p>
        <StandardTableauxDemo />
        <DeepDive title="Standard Young Tableaux" accentColor="rose">
          <p>
            For each partition shape, enumerate all possible standard fillings. Each filling
            corresponds to a basis vector in the irreducible representation. Hover over a tableau
            to see the increasing condition highlighted.
          </p>
          <p>
            <strong>Key insight:</strong> The partition [n] (one row) has exactly 1 standard
            tableau and corresponds to the trivial representation. The partition [1,...,1] (one column)
            also has 1 standard tableau and corresponds to the sign representation.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Partitions and Their Growth
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide n and watch every partition of n appear, along with the count p(n). It also counts
          the conjugacy classes and the irreducibles of Sn.
        </p>
        <PartitionCountDemo />
        <DeepDive title="Partitions and Their Growth" accentColor="rose">
          <p>
            The partition function p(n) counts the number of ways to write n as a sum of positive
            integers. It grows rapidly and has deep connections to number theory via Ramanujan&apos;s
            congruences and the Hardy-Ramanujan formula.
          </p>
          <p>
            <strong>Key insight:</strong> p(n) = number of conjugacy classes of Sn = number of
            irreducible representations of Sn. This triple equality is one of the most beautiful
            facts in algebra.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Young diagrams</strong> -- partitions of n, drawn as box arrangements</li>
          <li><strong>Standard tableaux</strong> -- fillings with entries increasing along rows and down columns</li>
          <li><strong>Hook length formula</strong> -- dim = n! / product of hook lengths</li>
          <li><strong>Triple bijection</strong> -- partitions, conjugacy classes, and irreducibles of Sn</li>
        </ul>
      </section>
    </RepresentationTheoryPageLayout>
  );
}
