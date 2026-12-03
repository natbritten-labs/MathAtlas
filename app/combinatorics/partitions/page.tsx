'use client';

import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FerrersDiagramDemo } from '@/components/Combinatorics/FerrersDiagramDemo';
import { ConjugatePartitionDemo } from '@/components/Combinatorics/ConjugatePartitionDemo';
import { YoungTableauxDemo } from '@/components/Combinatorics/YoungTableauxDemo';

export default function PartitionsPage() {
  return (
    <CombinatoricsPageLayout slug="partitions">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Integer Partitions
        </h2>
        <p className="text-foreground/80">
          How many ways can you break a number into smaller pieces? Stacking the pieces as rows of boxes reveals hidden patterns.
        </p>
      </section>

      {/* Demo 1: Ferrers Diagrams */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Ferrers Diagrams
        </h2>
        <p className="text-foreground/80 mb-4">
          Browse all partitions of n as rows of boxes and watch the count p(n) climb as n grows.
        </p>
        <FerrersDiagramDemo />
        <DeepDive title="Ferrers Diagrams" accentColor="orange">
          <p>
            A <strong>partition</strong> of a positive integer n is a way of writing n as a
            sum of positive integers, where order does not matter. For example, 4 can be
            partitioned as 4, 3+1, 2+2, 2+1+1, and 1+1+1+1 -- giving p(4) = 5. The partition
            function p(n) grows rapidly and has deep connections to number theory, algebra,
            and even physics.
          </p>
          <p>
            A <strong>Ferrers diagram</strong> represents a partition as rows of dots or boxes,
            with row lengths in decreasing order. The partition (4, 2, 1) of 7 has a row of
            4 dots, then 2, then 1. This visual representation makes many partition identities
            transparent. Browse all partitions of n and see the partition count p(n) grow.
          </p>
          <p>
            <strong>Key insight:</strong> The partition function p(n) has no simple closed form,
            but Ramanujan discovered remarkable congruences: p(5k+4) &equiv; 0 (mod 5),
            p(7k+5) &equiv; 0 (mod 7), and p(11k+6) &equiv; 0 (mod 11).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Conjugate Partitions */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Conjugate Partitions and the Durfee Square
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the partitions of n and press Transpose to flip each one across its diagonal. Look for the ones that stay the same, and for the Durfee square.
        </p>
        <ConjugatePartitionDemo />
        <DeepDive title="Conjugate Partitions and the Durfee Square" accentColor="orange">
          <p>
            The <strong>conjugate</strong> of a partition is obtained by transposing its Ferrers
            diagram -- reflecting it along the main diagonal. Rows become columns and vice versa.
            A partition that equals its own conjugate is called <strong>self-conjugate</strong>.
            The <strong>Durfee square</strong> is the largest square that fits in the top-left
            corner of the diagram.
          </p>
          <p>
            <strong>Key insight:</strong> Self-conjugate partitions of n are in bijection
            with partitions of n into distinct odd parts. The Durfee square size is a key
            invariant used in partition identities and q-series.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Young Tableaux */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Standard Young Tableaux
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a shape and fill it with 1 to n so rows and columns increase. Show the hook lengths to see how many fillings exist.
        </p>
        <YoungTableauxDemo />
        <DeepDive title="Standard Young Tableaux" accentColor="orange">
          <p>
            A <strong>standard Young tableau</strong> fills a Young diagram with the numbers
            1 through n so that entries increase along each row (left to right) and down
            each column. The number of standard tableaux of a given shape is given by the
            elegant <strong>hook length formula</strong>: f&#x3BB; = n! / &Pi; h(u),
            where h(u) is the hook length at cell u.
          </p>
          <p>
            <strong>Key insight:</strong> The hook length at a cell counts the cells
            directly to its right and below it, plus the cell itself. The hook length
            formula, discovered by Frame, Robinson, and Thrall in 1954, remains one of
            the most beautiful results in algebraic combinatorics.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Integer partitions are unordered sums; p(n) counts them and grows rapidly.</li>
          <li>Ferrers diagrams make partition identities visual and transparent.</li>
          <li>Conjugation transposes the diagram; self-conjugate partitions have special properties.</li>
          <li>The hook length formula counts standard Young tableaux elegantly.</li>
        </ul>
      </section>
    </CombinatoricsPageLayout>
  );
}
