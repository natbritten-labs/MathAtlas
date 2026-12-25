import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RecursionTreeDemo } from '@/components/Algorithms/Recurrences/RecursionTreeDemo';
import { MasterCheckDemo } from '@/components/Algorithms/Recurrences/MasterCheckDemo';
import { UnevenSplitDemo } from '@/components/Algorithms/Recurrences/UnevenSplitDemo';

export const metadata: Metadata = {
  title: 'Recurrences and the Master Theorem | Algorithms | MathAtlas',
  description:
    'Draw the recursion tree of any divide-and-conquer recurrence, check the master theorem against exact solutions and counts measured from merge sort, binary search and Karatsuba multiplication, and split unevenly to see why quicksort survives bad pivots.',
};

const LINK = 'text-module hover:underline';

export default function RecurrencesPage() {
  return (
    <AlgorithmsPageLayout slug="recurrences">
      <div className="space-y-12">
        <PageHeader title="Recurrences and the Master Theorem">
          <p>
            A divide-and-conquer algorithm splits a problem of size n into a pieces of size n/b, solves each the same way, and spends about nᵈ work splitting and combining. Its cost
            obeys a recurrence, T(n) = a·T(n/b) + nᵈ, an equation that refers to itself. Solving it predicts the growth rate before a single line of code is run. This lesson solves
            such recurrences with a picture, the recursion tree, and checks the predictions against counts measured from real programs.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="The Recursion Tree"
            description={
              <p>
                Each row is one level of the recursion: how many subproblems there are, how big each is, and the total work they do. Pick an algorithm or set a, b and d yourself,
                and watch whether the bars shrink, stay level or grow.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <RecursionTreeDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Level k has aᵏ subproblems of size n/bᵏ, so it does aᵏ(n/bᵏ)ᵈ = nᵈ(a/bᵈ)ᵏ work. The levels form a geometric series with ratio a/bᵈ, and a geometric series is dominated by
            its largest term. If the ratio is below 1 the top level wins; if it is above 1 the bottom level, with its n<sup>log<sub>b</sub> a</sup> leaves, wins; if it is exactly 1 every level costs
            nᵈ, and there are log<sub>b</sub> n of them.
          </p>
          <TheoremProof
            accent="indigo"
            name="the master theorem"
            statement={
              <>
                Let T(n) = a·T(n/b) + Θ(nᵈ) with a ≥ 1, b &gt; 1, d ≥ 0, and let c = log<sub>b</sub> a. Then T(n) = Θ(nᶜ) if d &lt; c; T(n) = Θ(nᵈ log n) if d = c; and T(n) = Θ(nᵈ) if d &gt; c.
              </>
            }
          >
            <p>Sum the levels of the recursion tree, from level 0 to level log<sub>b</sub> n, with r = a/bᵈ:</p>
            <Formula>
              T(n) = Θ(nᵈ · (1 + r + r² + … + r<sup>log<sub>b</sub> n</sup>)).
            </Formula>
            <p>
              If d &lt; c then r &gt; 1 and the last term dominates: nᵈ r<sup>log<sub>b</sub> n</sup> = nᵈ · n<sup>log<sub>b</sub> a − d</sup> = nᶜ. If d = c then r = 1 and the bracket is log<sub>b</sub> n + 1. If d &gt; c then
              r &lt; 1 and the bracket is at most 1/(1 − r), a constant.
            </p>
          </TheoremProof>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Checking the Theorem Against Real Counts"
            description={
              <p>
                For each algorithm the library runs the real code at doubling sizes and counts its operations. The chart shows the measurements, the exact recurrence, and the
                master theorem’s growth rate.
              </p>
            }
          />
          <ClientOnly minHeight={560}>
            <MasterCheckDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Anatoly Karatsuba found in 1960 that two n-digit numbers can be multiplied with three half-size products instead of four. The master theorem turns that one saving into a
            new exponent, log₂ 3 ≈ 1.585 instead of 2. Volker Strassen did the same for matrices in 1969, with 7 half-size products instead of 8, giving n<sup>2.807</sup>; by 2026 the exponent for matrices was down to 9/4, by proofs not yet refereed (see{' '}
            <ModuleLink href="/fast-multiplication">Fast Multiplication</ModuleLink>). The multiplication story continues in{' '}
            <Link href="/algorithms/fft" className={LINK}>
              Fast Multiplication and the FFT
            </Link>
            .
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Lopsided Splits"
            description={
              <p>
                Quicksort rarely splits exactly in half. Suppose every pivot lands a fixed fraction α of the way along. Slide α and compare the cost with perfect halves.
              </p>
            }
          />
          <ClientOnly minHeight={520}>
            <UnevenSplitDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The master theorem needs equal pieces, but the recursion tree argument does not: each level still costs at most n, and the depth is log base 1/(1 − α) of n, which is a
            constant multiple of log n for any fixed α &gt; 0. A 10% / 90% split costs only about twice as much as perfect halves. This is why quicksort is robust: it needs pivots that
            are not too extreme, not pivots that are perfect. See{' '}
            <Link href="/algorithms/merge-sort-and-quicksort" className={LINK}>
              Merge Sort and Quicksort
            </Link>
            .
          </p>
          <DeepDive title="Beyond the master theorem: Akra–Bazzi" accentColor="indigo">
            <p>
              In 1998 Mohamad Akra and Louay Bazzi gave a method that handles unequal pieces. For T(n) = Σ aᵢ T(bᵢ n) + g(n), find the number p with Σ aᵢ bᵢᵖ = 1. Then
            </p>
            <Formula>
              T(n) = Θ(nᵖ (1 + ∫₁ⁿ g(u) / u<sup>p+1</sup> du)).
            </Formula>
            <p>
              For the lopsided quicksort, a₁ = a₂ = 1, b₁ = α, b₂ = 1 − α, so p = 1 for every α, and g(u) = u makes the integral ln n: Θ(n log n), as the demo measured. For the
              median-of-medians selection algorithm (Blum, Floyd, Pratt, Rivest and Tarjan, 1973), T(n) = T(n/5) + T(7n/10) + n has 1/5 + 7/10 &lt; 1, so p &lt; 1 and the cost is
              linear. Recurrences also appear in counting problems; see <ModuleLink href="/combinatorics">Combinatorics</ModuleLink>.
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>A divide-and-conquer algorithm’s cost satisfies a recurrence T(n) = a·T(n/b) + nᵈ.</li>
            <li>The recursion tree’s level costs form a geometric series with ratio a/bᵈ; the largest term decides the growth.</li>
            <li>Master theorem: compare d with log<sub>b</sub> a. Leaves win (nᶜ), every level ties (nᵈ log n), or the root wins (nᵈ).</li>
            <li>Uneven but fixed splits still give n log n; only splits that remove a constant number of items at a time give n².</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/merge-sort-and-quicksort" className={LINK}>
              Merge Sort and Quicksort
            </Link>{' '}
            for the algorithms behind these recurrences,{' '}
            <Link href="/algorithms/fft" className={LINK}>
              Fast Multiplication and the FFT
            </Link>{' '}
            for Karatsuba in action, and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for solving recurrences exactly.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
