import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SortStepper } from '@/components/Algorithms/shared/SortStepper';
import { MergeTreeDemo } from '@/components/Algorithms/MergeQuick/MergeTreeDemo';
import { SortRaceDemo } from '@/components/Algorithms/MergeQuick/SortRaceDemo';

export const metadata: Metadata = {
  title: 'Merge Sort and Quicksort | Algorithms | MathAtlas',
  description:
    'Divide and conquer: step merge sort and quicksort with four pivot rules and two partition schemes, see merge sort’s n log n level by level, and race both against insertion sort until sorted input turns quicksort quadratic.',
};

const LINK = 'text-module hover:underline';

export default function MergeQuickPage() {
  return (
    <AlgorithmsPageLayout slug="merge-sort-and-quicksort">
      <div className="space-y-12">
        <PageHeader title="Merge Sort and Quicksort">
          <p>
            The simple sorts compare almost every pair. Divide and conquer does better by splitting the list, sorting the pieces the same way, and combining them. Merge sort splits
            blindly in the middle and does its work when combining; quicksort does its work when splitting, by putting small values on one side of a pivot and large ones on the other,
            and then has nothing to combine. Both bring the cost down from n² to about n log n, and the difference is enormous: for a million values, around twenty million comparisons
            instead of five hundred billion.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Divide and Conquer, Step by Step"
            description={
              <p>
                Step merge sort: the shaded band is the range being merged, and values are written back in order. Then switch to quicksort and choose a pivot rule and a partition
                scheme; the violet bar is the pivot, which lands in its final place at the end of each partition.
              </p>
            }
          />
          <ClientOnly minHeight={700}>
            <SortStepper
              algorithms={['merge', 'quick']}
              initial="merge"
              initialN={20}
              maxN={64}
              quickControls
              summary={(alg, c, n) =>
                `n log₂ n = ${Math.round(n * Math.log2(n))} and n(n − 1)/2 = ${(n * (n - 1)) / 2}.${alg === 'quick' ? ' Try sorted input with the first-element pivot.' : ''}`
              }
            />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Merging two sorted lists is easy: compare their front values and take the smaller, so each comparison places one value. Partitioning is just as cheap: one sweep compares
            every value with the pivot. Lomuto’s scheme sweeps from the left and keeps a boundary between small and large values; Hoare’s original scheme closes in from both ends and
            swaps pairs that are on the wrong sides, which makes fewer swaps and splits runs of equal values evenly.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Why Merge Sort Is n log n"
            description={
              <p>
                Merge sort’s recursion tree, with the comparisons each merge actually made. Read the level totals on the right, and count the levels.
              </p>
            }
          />
          <ClientOnly minHeight={460}>
            <MergeTreeDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="von Neumann, 1945"
            statement={
              <>
                Merge sort sorts n values with at most n⌈log₂ n⌉ comparisons, on every input.
              </>
            }
          >
            <p>
              A merge of k values takes at most k − 1 comparisons, since each comparison outputs one value and the last value needs none. The merges on one level of the recursion tree
              cover disjoint ranges that together hold all n values, so a level costs at most n. Each level halves the range sizes, so after ⌈log₂ n⌉ levels every range has one value.
              In total:
            </p>
            <Formula>comparisons ≤ n · ⌈log₂ n⌉.</Formula>
          </TheoremProof>
          <p className="text-sm leading-relaxed text-muted-foreground">
            John von Neumann wrote a merge sort for the EDVAC computer in 1945, one of the first programs written for a stored-program computer. The same tree, with any split and any
            combining cost, is the subject of{' '}
            <Link href="/algorithms/recurrences" className={LINK}>
              Recurrences
            </Link>
            .
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="The Race, and Quicksort’s Weak Spot"
            description={
              <p>
                Five sorts on inputs of doubling size, counted. Start with random input, then try sorted, reversed and up-then-down input and watch which line jumps to n².
              </p>
            }
          />
          <ClientOnly minHeight={520}>
            <SortRaceDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Quicksort with a fixed pivot rule has inputs that make it quadratic, and sorted data, which is common in practice, is one of them for the naive rule. A random pivot fixes
            this: no input is bad for it, only bad luck is, and bad luck at scale is astronomically unlikely. Its expected cost is computed below. Tony Hoare invented quicksort in 1959,
            while working on machine translation in Moscow, and published it in 1961.
          </p>
          <DeepDive title="Quicksort’s expected cost, 2n ln n" accentColor="indigo">
            <p>
              Label the values by rank, 1 to n. Values i &lt; j are compared at most once, and only if one of them is the first pivot chosen among i, i + 1, …, j: any pivot strictly
              between them separates them for ever. With random pivots each of those j − i + 1 values is equally likely to be first, so the chance that i and j are compared is 2/(j −
              i + 1). Adding over all pairs:
            </p>
            <Formula>E[comparisons] = Σ 2/(j − i + 1) = 2(n + 1)Hₙ − 4n ≈ 2n ln n ≈ 1.39 n log₂ n.</Formula>
            <p>
              So random quicksort makes about 39% more comparisons than the best possible, yet it is often faster than merge sort in practice: it sorts in place, its inner loop is
              tiny, and it reads memory in order, which caches reward; see <ModuleLink href="/how-computers-work/caches">How Computers Work: Caches</ModuleLink>. Library sorts combine
              ideas: introsort runs quicksort but switches to heapsort if the recursion gets too deep, and Timsort, used by Python, finds runs that are already sorted and merges them.
              How close any sort can get to log₂ n! comparisons is in{' '}
              <Link href="/algorithms/information-theory" className={LINK}>
                The Sorting Lower Bound
              </Link>
              .
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Divide and conquer: split the input, solve the parts the same way, combine the answers.</li>
            <li>Merge sort splits in the middle and merges in linear time; ⌈log₂ n⌉ levels of at most n comparisons give n log₂ n on every input.</li>
            <li>Quicksort partitions around a pivot; balanced splits give n log n, but a fixed pivot rule has inputs (sorted ones for the first element) that make it n².</li>
            <li>A random pivot makes every input fast in expectation: about 2n ln n ≈ 1.39 n log₂ n comparisons.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/recurrences" className={LINK}>
              Recurrences
            </Link>{' '}
            for analysing any divide-and-conquer algorithm,{' '}
            <Link href="/algorithms/information-theory" className={LINK}>
              The Sorting Lower Bound
            </Link>{' '}
            for why n log n is the limit, and <ModuleLink href="/probability">Probability</ModuleLink> for linearity of expectation, the tool behind quicksort’s average.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
