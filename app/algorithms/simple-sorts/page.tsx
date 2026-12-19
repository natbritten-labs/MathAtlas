import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SortStepper } from '@/components/Algorithms/shared/SortStepper';
import { InputShapeDemo } from '@/components/Algorithms/SimpleSorts/InputShapeDemo';
import { InversionsDemo } from '@/components/Algorithms/SimpleSorts/InversionsDemo';

export const metadata: Metadata = {
  title: 'Simple Sorts | Algorithms | MathAtlas',
  description:
    'Insertion sort, selection sort and bubble sort stepped and counted on arrays you shape by dragging. Their best and worst inputs, and inversions: the exact cost of insertion sort.',
};

const LINK = 'text-module hover:underline';

export default function SimpleSortsPage() {
  return (
    <AlgorithmsPageLayout slug="simple-sorts">
      <div className="space-y-12">
        <PageHeader title="Simple Sorts">
          <p>
            Sorting is the most studied problem in computing, because so much else is easier on sorted data: searching, finding duplicates, merging, ranking. The simplest sorting
            methods are the ones people use on a hand of cards. They are easy to state and easy to prove correct, and they all share one weakness: on a typical input they compare
            nearly every pair, about n²/2 comparisons.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Three Ways to Sort"
            description={
              <p>
                Pick a sort and step through it. Insertion sort slides each new value left into place; selection sort finds the smallest remaining value and moves it to the front;
                bubble sort swaps neighbours that are out of order, pass after pass. Drag the bars to draw your own input.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <SortStepper algorithms={['insertion', 'selection', 'bubble']} initial="insertion" />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="insertion sort"
            statement={<>Insertion sort leaves any list of n values in non-decreasing order.</>}
          >
            <p>
              <em>Invariant:</em> before value number i is inserted, the first i positions hold the first i values of the input, in sorted order. This holds for i = 1, since one value
              is sorted. Inserting the next value swaps it left past every larger value and stops at the first value not larger than it, so the first i + 1 positions are sorted
              afterwards. When i = n the whole list is sorted.
            </p>
          </TheoremProof>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Selection sort has a different invariant: the first i positions hold the i smallest values, in order, and never change again, which is why its green bars appear from the
            left one at a time. Bubble sort’s invariant is the mirror image: after k passes the k largest values sit at the end.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Best and Worst Inputs"
            description={
              <p>
                The same three sorts on six kinds of input, counted. The chart follows one kind of input as n doubles; the table compares all of them at one size.
              </p>
            }
          />
          <ClientOnly minHeight={700}>
            <InputShapeDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Insertion sort adapts to its input: n − 1 comparisons on a sorted list, n²/2 on a reversed one. Selection sort does the same n(n − 1)/2 comparisons whatever it is given,
            but at most n − 1 swaps, which matters when moving a value is expensive. Bubble sort is easy to describe and does well only on nearly sorted input; it makes exactly as many
            swaps as insertion sort, one per inversion, but usually more comparisons. All three are Θ(n²) in the worst case. Breaking that barrier needs a new idea, the subject of{' '}
            <Link href="/algorithms/merge-sort-and-quicksort" className={LINK}>
              Merge Sort and Quicksort
            </Link>
            .
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Inversions: the Exact Cost"
            description={
              <p>
                Every pair of values in the wrong order is drawn as an arc. Step through insertion sort one swap at a time and count the arcs.
              </p>
            }
          />
          <ClientOnly minHeight={520}>
            <InversionsDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="inversions"
            statement={
              <>
                Insertion sort on a list with I inversions makes exactly I swaps and between I and I + n − 1 comparisons. A random ordering of n distinct values has n(n − 1)/4
                inversions on average.
              </>
            }
          >
            <p>
              Each swap exchanges neighbours a[j − 1] &gt; a[j]. That pair stops being an inversion, and every other pair keeps its relative order, so the count drops by exactly one.
              The sort ends with no inversions, so it made I swaps. Each comparison either causes a swap or ends the current insertion, which happens at most n − 1 times.
            </p>
            <p>
              For the average: each of the n(n − 1)/2 pairs is in the wrong order in exactly half of all orderings (reverse the list to pair them up), so by linearity of expectation
              the average is n(n − 1)/4.
            </p>
          </TheoremProof>
          <DeepDive title="Any sort that swaps neighbours is quadratic" accentColor="indigo">
            <p>
              The argument above applies to any algorithm that only swaps adjacent values, bubble sort included: each such swap removes at most one inversion, so on a reversed list,
              which has all n(n − 1)/2 pairs inverted, it needs n(n − 1)/2 swaps. To beat n² a sort must move values long distances in one step, as merge sort, quicksort and Shell sort
              do. Counting inversions is itself a classic divide-and-conquer exercise: the library behind this lesson counts them in Θ(n log n) time by merging. How many permutations have a given number
              of inversions is a classic question in <ModuleLink href="/combinatorics">Combinatorics</ModuleLink>.
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Insertion, selection and bubble sort are each proved correct by an invariant about the part of the list already finished.</li>
            <li>All three make about n²/2 comparisons in the worst case; insertion and bubble sort need only n − 1 on sorted input, selection sort always needs n(n − 1)/2.</li>
            <li>Insertion sort makes exactly one swap per inversion, so its cost measures how unsorted the input is; random input has n(n − 1)/4 inversions on average.</li>
            <li>Any sort that only swaps neighbours needs Θ(n²) swaps in the worst case.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/merge-sort-and-quicksort" className={LINK}>
              Merge Sort and Quicksort
            </Link>{' '}
            for sorting in n log n time,{' '}
            <Link href="/algorithms/information-theory" className={LINK}>
              The Sorting Lower Bound
            </Link>{' '}
            for why no comparison sort can do better, and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for permutations.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
