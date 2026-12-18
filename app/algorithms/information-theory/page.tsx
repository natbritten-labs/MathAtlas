import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DecisionTreeDemo } from '@/components/Algorithms/LowerBound/DecisionTreeDemo';
import { AdversaryDemo } from '@/components/Algorithms/LowerBound/AdversaryDemo';
import { RadixSortDemo } from '@/components/Algorithms/LowerBound/RadixSortDemo';

export const metadata: Metadata = {
  title: 'The Sorting Lower Bound | Algorithms | MathAtlas',
  description:
    'Why no comparison sort can beat n log n: build the decision tree of a real sort on every ordering, play against an adversary who answers to keep you guessing, and escape the bound with radix sort, which never compares.',
};

const LINK = 'text-module hover:underline';

export default function SortingLowerBoundPage() {
  return (
    <AlgorithmsPageLayout slug="information-theory">
      <div className="space-y-12">
        <PageHeader title="The Sorting Lower Bound">
          <p>
            Merge sort uses about n log₂ n comparisons. Could a cleverer sort use n, or n log log n? For sorts that learn about the input only by comparing two items, the answer is no,
            and the proof does not depend on how the sort works. It counts information. There are n! possible orders, each comparison has two answers, and a sort must ask enough
            questions to tell all the orders apart.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="A Sort as a Tree of Questions"
            description={
              <p>
                Run a sort on every possible ordering of n items and record the questions it asks. The result is a binary tree: each box is a comparison, each dot an ordering. Pick a
                sort and follow a path.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <DecisionTreeDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="the decision-tree bound"
            statement={
              <>
                Any comparison sort makes at least ⌈log₂ n!⌉ comparisons on some input, and at least log₂ n! on average over all inputs. Since log₂ n! = n log₂ n − n log₂ e + O(log
                n), this is Ω(n log n).
              </>
            }
          >
            <p>
              Different orderings need different rearrangements, so they must end at different leaves of the decision tree: the tree has at least n! leaves. A binary tree of height h
              has at most 2ʰ leaves, so 2ʰ ≥ n! and h ≥ log₂ n!. The average depth of N leaves in a binary tree is at least log₂ N, by Kraft’s inequality: Σ 2<sup>−depth</sup> ≤ 1.
            </p>
            <p>Finally, by comparing the sum with an integral,</p>
            <Formula>log₂ n! = Σₖ log₂ k ≥ ∫₁ⁿ log₂ x dx = n log₂ n − (n − 1) log₂ e.</Formula>
          </TheoremProof>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Merge sort is within a few percent of the bound, and insertion sort is not. For small n, people have searched for sorts that meet the bound exactly. Lester Ford and Selmer
            Johnson’s merge insertion (1959) needs 7 comparisons for 5 items, matching ⌈log₂ 120⌉ = 7, and for 12 items it needs 30, one more than the bound; in 1965 Mark Wells showed
            by computer search that 30 cannot be improved.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Playing Against an Adversary"
            description={
              <p>
                The same bound as a game. Some items have a hidden order, but the adversary has not chosen it: it answers each question whichever way leaves more orders possible. Find
                the order in as few questions as you can.
              </p>
            }
          />
          <ClientOnly minHeight={520}>
            <AdversaryDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Each answer at best halves the orders left, so starting from n! the game lasts at least ⌈log₂ n!⌉ questions, however you play. The bar shows what is left in bits, log₂ of
            the number of orders, the same unit <ModuleLink href="/information-theory">Information Theory</ModuleLink> uses to measure uncertainty: sorting n items requires learning
            log₂ n! bits, and a yes-or-no answer carries at most one. Binary search meets the same kind of bound: finding one of n positions needs log₂ n questions, which is why
            the ⌊log₂ n⌋ + 1 probes in{' '}
            <Link href="/algorithms/searching" className={LINK}>
              Searching
            </Link>{' '}
            cannot be beaten by comparisons.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Escaping the Bound: Radix Sort"
            description={
              <p>
                The bound covers sorts that only compare. If the keys are numbers with a few digits, a sort can read the digits instead. Step through radix sort, which deals the keys
                into buckets one digit at a time.
              </p>
            }
          />
          <ClientOnly minHeight={560}>
            <RadixSortDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Electric card sorters, descended from Herman Hollerith’s tabulating machines for the 1890 United States census, sorted punched cards this way: one column per pass, least
            significant first, each pass dropping cards into ten pockets. Radix sort runs in time proportional to n times the number of digits, linear for keys of fixed length. It is
            not a contradiction of the lower bound but a reminder of its assumption: a model of computation decides what counts as one step.
          </p>
          <DeepDive title="What the lower bound does and does not say" accentColor="indigo">
            <p>
              The bound applies to the <em>comparison model</em>: the algorithm may compare two keys and move them, but never look inside one. Merge sort, quicksort, heapsort and
              insertion sort all live there, and so do sorts for strings or any data with only an ordering. Counting sort, radix sort and bucket sort step outside it by using keys as
              array indices.
            </p>
            <p>
              Even outside the comparison model, sorting n machine words is not known to be possible in linear time in general. Yijie Han and Mikkel Thorup showed in 2002 that n
              integers can be sorted in O(n √(log log n)) expected time on a standard word-RAM machine; whether O(n) is possible is open. The same kind of information argument gives
              lower bounds for searching, for selecting the median and for merging; the general study of such bounds is part of{' '}
              <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>.
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>A comparison sort on n items is a binary decision tree with at least n! leaves, one for each ordering.</li>
            <li>A binary tree with n! leaves has height at least log₂ n!, so every comparison sort needs ⌈log₂ n!⌉ = Θ(n log n) comparisons in the worst case.</li>
            <li>An adversary that answers to keep the most orders alive forces the same bound: each answer gives at most one bit of information.</li>
            <li>Radix and counting sort escape the bound by reading digits instead of comparing, sorting fixed-length keys in linear time.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/merge-sort-and-quicksort" className={LINK}>
              Merge Sort and Quicksort
            </Link>{' '}
            for sorts close to the bound, <ModuleLink href="/information-theory">Information Theory</ModuleLink> for bits and entropy,{' '}
            <Link href="/algorithms/greedy-algorithms" className={LINK}>
              Greedy Algorithms
            </Link>{' '}
            for Huffman codes, where the same tree-of-questions picture measures compression, and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for counting n!.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
