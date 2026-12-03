'use client';

import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PermutationAnimatorDemo } from '@/components/Combinatorics/PermutationAnimatorDemo';
import { DerangementExplorerDemo } from '@/components/Combinatorics/DerangementExplorerDemo';
import { CycleDecompositionDemo } from '@/components/Combinatorics/CycleDecompositionDemo';

export default function PermutationsPage() {
  return (
    <CombinatoricsPageLayout slug="permutations">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Permutations and Their Structure
        </h2>
        <p className="text-foreground/80">
          Rearranging just a handful of objects gives a surprising number of orders, and each one hides a structure of cycles.
        </p>
      </section>

      {/* Demo 1: Permutation Animator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          All n! Permutations
        </h2>
        <p className="text-foreground/80 mb-4">
          Raise n from 2 to 5 and watch the list of arrangements grow: each new element multiplies the count by the next integer.
        </p>
        <PermutationAnimatorDemo />
        <DeepDive title="All n! Permutations" accentColor="orange">
          <p>
            A <strong>permutation</strong> is a rearrangement of objects. The number of ways
            to arrange n distinct objects is n! (n factorial), which grows explosively: 5! = 120,
            10! = 3,628,800. Permutations are more than just counts -- they have rich internal
            structure revealed by cycle decomposition.
          </p>
          <p>
            For small n, we can list every possible arrangement. Watch how the number of
            permutations grows factorially: from 2 arrangements of 2 elements to 120
            arrangements of 5 elements. Each permutation is a complete reordering where
            every element appears exactly once.
          </p>
          <p>
            <strong>Key insight:</strong> The factorial n! counts permutations because
            we have n choices for the first position, n-1 for the second, n-2 for the
            third, and so on: n! = n &times; (n-1) &times; (n-2) &times; ... &times; 1.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Derangement Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Derangements: No Fixed Points
        </h2>
        <p className="text-foreground/80 mb-4">
          Change n and see which permutations leave nothing in its original place. Notice the fraction settling near 1/e &asymp; 36.8%.
        </p>
        <DerangementExplorerDemo />
        <DeepDive title="Derangements: No Fixed Points" accentColor="orange">
          <p>
            A <strong>derangement</strong> is a permutation where no element remains in its
            original position. The classic example: if n people each put their hat in a pile
            and randomly grab one, what is the probability that nobody gets their own hat?
            The answer converges rapidly to 1/e &asymp; 36.8%.
          </p>
          <p>
            <strong>Key insight:</strong> The number of derangements !n = n! &times;
            &Sigma;(-1)&#x1D4F;/k! for k from 0 to n. The ratio !n/n! converges to
            1/e so quickly that rounding to the nearest integer gives the exact count
            for n &ge; 1.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Cycle Decomposition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cycle Decomposition
        </h2>
        <p className="text-foreground/80 mb-4">
          Build a permutation by clicking elements, or press Random, and watch it break into disjoint cycles.
        </p>
        <CycleDecompositionDemo />
        <DeepDive title="Cycle Decomposition" accentColor="orange">
          <p>
            Every permutation can be uniquely decomposed into <strong>disjoint cycles</strong>.
            A cycle (a b c) means a &rarr; b &rarr; c &rarr; a. Fixed points are 1-cycles.
            This decomposition reveals the algebraic structure of permutations and connects
            to group theory. Build a permutation by clicking elements and see its cycles emerge.
          </p>
          <p>
            <strong>Key insight:</strong> Cycle decomposition is unique (up to ordering
            of cycles and starting point within each cycle). The cycle type -- the multiset
            of cycle lengths -- determines the conjugacy class in the symmetric group S<sub>n</sub>.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>n! counts the total number of ways to arrange n distinct objects.</li>
          <li>Derangements (!n) count permutations with no fixed points; !n/n! &rarr; 1/e.</li>
          <li>Every permutation decomposes uniquely into disjoint cycles.</li>
          <li>Cycle structure connects counting to abstract algebra and group theory.</li>
        </ul>
      </section>
    </CombinatoricsPageLayout>
  );
}
