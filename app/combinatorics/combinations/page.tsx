'use client';

import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SubsetSelectorDemo } from '@/components/Combinatorics/SubsetSelectorDemo';
import { PascalTriangleDemo } from '@/components/Combinatorics/PascalTriangleDemo';
import { BinomialTheoremDemo } from '@/components/Combinatorics/BinomialTheoremDemo';

export default function CombinationsPage() {
  return (
    <CombinatoricsPageLayout slug="combinations">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Combinations and Pascal&apos;s Triangle
        </h2>
        <p className="text-foreground/80">
          When order stops mattering, counting turns into choosing, and the numbers that come out build Pascal&apos;s triangle.
        </p>
      </section>

      {/* Demo 1: Subset Selector */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Choosing k from n
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick n and k and look through every k-item selection. Compare C(n, k) with C(n, n-k): they always match.
        </p>
        <SubsetSelectorDemo />
        <DeepDive title="Choosing k from n" accentColor="orange">
          <p>
            While permutations care about order, <strong>combinations</strong> count unordered
            selections. &quot;How many ways can you choose k items from n?&quot; is answered by
            the binomial coefficient C(n, k) = n! / (k!(n-k)!). These numbers form
            Pascal&apos;s triangle, one of the most pattern-rich objects in all of mathematics.
          </p>
          <p>
            The binomial coefficient C(n, k) counts the number of ways to choose k items from
            a set of n, where order does not matter. Notice the symmetry: C(n, k) = C(n, n-k),
            because choosing which k to include is equivalent to choosing which n-k to exclude.
          </p>
          <p>
            <strong>Key insight:</strong> C(n, k) = C(n, n-k) is not just an algebraic
            identity -- it reflects a bijection: every k-element subset corresponds to a
            unique (n-k)-element complement.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Pascal's Triangle */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Pascal&apos;s Triangle Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Add rows and toggle the highlighting modes. Color by odd and even to see the Sierpinski triangle appear.
        </p>
        <PascalTriangleDemo />
        <DeepDive title="Pascal's Triangle Explorer" accentColor="orange">
          <p>
            Pascal&apos;s triangle arranges binomial coefficients in rows: row n contains
            C(n, 0), C(n, 1), ..., C(n, n). Each entry equals the sum of the two entries
            above it. Toggle highlighting modes to discover hidden patterns: the Sierpinski
            triangle from odd/even coloring, modular arithmetic patterns, and diagonal sequences.
          </p>
          <p>
            <strong>Key insight:</strong> Coloring Pascal&apos;s triangle by parity
            (odd = colored, even = dark) reveals the Sierpinski triangle fractal. This
            happens because C(n, k) mod 2 = 1 if and only if every bit of k is also a
            bit of n (Lucas&apos; theorem).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Binomial Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Binomial Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick n and watch (a + b)&#x207F; expand term by term, each coefficient lit up in Pascal&apos;s triangle.
        </p>
        <BinomialTheoremDemo />
        <DeepDive title="The Binomial Theorem" accentColor="orange">
          <p>
            The <strong>binomial theorem</strong> states that (a + b)&#x207F; =
            &Sigma; C(n, k) &middot; a&#x207F;&#x207B;&#x1D4F; &middot; b&#x1D4F;. Each
            term corresponds to choosing which k of the n factors contribute b (and the
            rest contribute a). Watch the expansion unfold term by term, with each coefficient
            linked to its position in Pascal&apos;s triangle.
          </p>
          <p>
            <strong>Key insight:</strong> The binomial theorem is not just a formula -- it
            is a counting statement. The coefficient C(n, k) counts the number of ways to
            pick k copies of b from n factors of (a + b).
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>C(n, k) counts unordered selections and satisfies the symmetry C(n, k) = C(n, n-k).</li>
          <li>Pascal&apos;s triangle encodes binomial coefficients with additive recurrence C(n,k) = C(n-1,k-1) + C(n-1,k).</li>
          <li>Hidden fractal and modular patterns emerge from simple coloring rules.</li>
          <li>The binomial theorem connects polynomial algebra to combinatorial counting.</li>
        </ul>
      </section>
    </CombinatoricsPageLayout>
  );
}
