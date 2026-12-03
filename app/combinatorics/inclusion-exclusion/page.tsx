'use client';

import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { VennDiagramDemo } from '@/components/Combinatorics/VennDiagramDemo';
import { DerangementsIEDemo } from '@/components/Combinatorics/DerangementsIEDemo';
import { EulerTotientDemo } from '@/components/Combinatorics/EulerTotientDemo';

export default function InclusionExclusionPage() {
  return (
    <CombinatoricsPageLayout slug="inclusion-exclusion">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Inclusion-Exclusion Principle
        </h2>
        <p className="text-foreground/80">
          Adding the sizes of overlapping sets counts some elements twice. Inclusion-exclusion fixes that with alternating signs.
        </p>
      </section>

      {/* Demo 1: Venn Diagram */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Venn Diagram Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between two and three sets and slide the set and overlap sizes. Watch the formula add singles, subtract pairs, and add the triple.
        </p>
        <VennDiagramDemo />
        <DeepDive title="Venn Diagram Calculator" accentColor="orange">
          <p>
            When counting elements in a union of overlapping sets, simply adding the set
            sizes overcounts elements that belong to multiple sets. The{' '}
            <strong>inclusion-exclusion principle</strong> corrects this by alternately
            adding and subtracting intersection sizes: |A &cup; B| = |A| + |B| - |A &cap; B|.
          </p>
          <p>
            Adjust set sizes and intersection sizes to see how inclusion-exclusion
            computes the union. With two sets, there is one correction term. With three
            sets, there are four correction terms -- and the formula alternates signs:
            add singles, subtract pairs, add the triple.
          </p>
          <p>
            <strong>Key insight:</strong> The alternating signs ensure each element is
            counted exactly once. An element in all three sets gets added 3 times,
            subtracted 3 times, then added 1 time = 1 net count.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Derangements via I-E */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Derangements via Inclusion-Exclusion
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the bar chart grow and shrink as each inclusion-exclusion correction is applied, homing in on the derangement count.
        </p>
        <DerangementsIEDemo />
        <DeepDive title="Derangements via Inclusion-Exclusion" accentColor="orange">
          <p>
            Let A&#x1D62; be the set of permutations fixing element i. The derangement
            count is n! minus the size of A&#x2081; &cup; A&#x2082; &cup; ... &cup; A&#x2099;.
            Applying inclusion-exclusion produces the alternating sum formula for !n. Watch
            the bar chart grow and shrink as each correction is applied.
          </p>
          <p>
            <strong>Key insight:</strong> At step k, we correct for overcounting by
            including or excluding permutations that fix at least the k specified
            positions. There are C(n, k) ways to choose the k positions, each
            contributing (n-k)! permutations.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Euler's Totient */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Euler&apos;s Totient Function
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick n and step through its prime factors, crossing out multiples of each one. What survives are the numbers coprime to n.
        </p>
        <EulerTotientDemo />
        <DeepDive title="Euler's Totient Function" accentColor="orange">
          <p>
            <strong>&phi;(n)</strong> counts the integers from 1 to n that are coprime to n.
            To compute it, we sieve out multiples of each prime factor of n using
            inclusion-exclusion: &phi;(n) = n &times; &Pi;(1 - 1/p). This elegant product
            formula emerges directly from the sieving process.
          </p>
          <p>
            <strong>Key insight:</strong> Euler&apos;s totient connects number theory to
            combinatorics through inclusion-exclusion. The formula &phi;(n) = n &times;
            &Pi;(1 - 1/p) is multiplicative: &phi;(ab) = &phi;(a)&phi;(b) when gcd(a,b) = 1.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Inclusion-exclusion corrects for overcounting in unions of overlapping sets.</li>
          <li>The formula alternates: add, subtract, add, subtract -- ensuring each element is counted once.</li>
          <li>Derangements and Euler&apos;s totient are classic applications of the principle.</li>
          <li>The sieve interpretation connects inclusion-exclusion to multiplicative number theory.</li>
        </ul>
      </section>
    </CombinatoricsPageLayout>
  );
}
