import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { HeapDemo } from '@/components/DataStructures/Heaps/HeapDemo';
import { BuildDemo } from '@/components/DataStructures/Heaps/BuildDemo';
import { HeapsortDemo } from '@/components/DataStructures/Heaps/HeapsortDemo';

export default function HeapsPage() {
  return (
    <DataStructuresPageLayout slug="heaps-and-priority-queues">
      <PageHeader title="Heaps and Priority Queues">
        <p>
          A hospital triage desk, a printer queue and a route planner all ask the same question again and again: of everything waiting, what comes first? A priority queue answers
          it. Keeping the items fully sorted would work but does more than is asked. A heap keeps just enough order to have the smallest item ready, and restores that order in about
          log₂ n steps after each change.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="A Tree Inside an Array">
          <p>
            In a min-heap no item is smaller than its parent, so the minimum is at the root. Push and pop numbers and step through the repairs. The tree and the array below it are
            the same data.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={640}>
          <HeapDemo />
        </ClientOnly>
        <Prose>
          <p>
            Because the tree is filled level by level with no gaps, it needs no pointers: the children of slot i are slots 2i + 1 and 2i + 2, and its parent is slot ⌊(i − 1)/2⌋. A
            push puts the item in the next free slot and swaps it upwards while it is smaller than its parent. A pop takes the root, moves the last item into its place, and swaps it
            down with its smaller child until it fits. Either way the item travels one path, and a tree of n items has only ⌊log₂ n⌋ + 1 levels. J. W. J. Williams published the heap
            in 1964, as part of a sorting algorithm.
          </p>
          <p>
            A heap is weaker than a search tree. It can produce the minimum, but finding any other key means looking through the whole array, since siblings are in no particular
            order.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Building a Heap in Linear Time">
          <p>
            Given n items at once, you could push them one by one. Robert Floyd found something better, also in 1964: treat the array as a tree already, and sift each parent down,
            starting from the last one and working back to the root. Compare the two on different inputs.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <BuildDemo />
        </ClientOnly>
        <TheoremProof accent="cyan" name="heapify is linear" statement={<>Building a heap of n items bottom-up takes fewer than 2n comparisons.</>}>
          <p>
            Sifting an item down one level costs at most two comparisons: one to choose the smaller child, one to compare with it. So the total is at most twice the sum of the
            heights of all the nodes, where a leaf has height 0. Number the slots from 1 for a moment, so that the left child of slot i is slot 2i. Going left j times from slot i
            leads to slot 2ʲi, and since rows fill from the left, slot i has height at least j exactly when 2ʲi ≤ n. So ⌊n/2ʲ⌋ nodes have height at least j, and the heights add up to
            ⌊n/2⌋ + ⌊n/4⌋ + ⌊n/8⌋ + …, which is less than n. Doubling gives fewer than 2n comparisons.
          </p>
        </TheoremProof>
        <Prose>
          <p>
            The reason is where the nodes are. Half of them are leaves, which need no work, and a quarter have height one. Pushing does the opposite: the many items at the bottom may
            each climb the whole height, which costs about n log₂ n when the input is in descending order.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Heapsort">
          <p>
            Turn the array into a heap with the largest item on top, then repeatedly swap the top with the last item of the heap and shrink the heap by one. The sorted part grows from
            the back.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={600}>
          <HeapsortDemo />
        </ClientOnly>
        <Prose>
          <p>
            Heapsort never needs more than about 2n log₂ n comparisons and uses no second array. <ModuleLink href="/algorithms/merge-sort-and-quicksort">Merge sort</ModuleLink>{' '}
            needs extra space, and quicksort has a quadratic worst case, yet quicksort usually wins in practice because it scans memory in order while heapsort jumps from slot i to
            slot 2i + 1. Many libraries combine them: they run quicksort and switch to heapsort if it goes badly, a method called introsort (David Musser, 1997).
          </p>
        </Prose>
        <DeepDive title="Heaps and shortest paths" accentColor="cyan">
          <p>
            Dijkstra’s algorithm for <ModuleLink href="/algorithms/shortest-paths">shortest paths</ModuleLink> repeatedly settles the closest vertex not yet settled, which is a pop.
            On a graph with n vertices and m edges a binary heap does this in O((n + m) log n) time. Michael Fredman and Robert Tarjan designed Fibonacci heaps in 1984 to lower a
            key in constant amortised time, which brings the total to O(m + n log n).
          </p>
          <p>
            In 2024 Bernhard Haeupler, Richard Hladík, Václav Rozhoň, Robert Tarjan and Jakub Tětek showed that with a suitable heap, one whose pops are cheap for recently added
            items, Dijkstra’s algorithm is universally optimal for sorting the vertices by distance: on every graph, no algorithm has a better worst case over the choice of edge
            weights, up to a constant factor. The paper won a best paper award at the FOCS conference that year.
          </p>
        </DeepDive>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>In a min-heap every item is at least as large as its parent, so the minimum is always at the root.</li>
          <li>The tree has no gaps, so it is stored as a plain array and relatives are found by arithmetic on indices.</li>
          <li>Push sifts up and pop sifts down, each along one path of at most ⌊log₂ n⌋ steps.</li>
          <li>Heapify builds a heap from n items in under 2n comparisons; n pushes can cost about n log₂ n.</li>
          <li>Heapsort sorts in place in O(n log n) time on every input.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/data-structures/choosing-a-structure" className={LINK}>
            Choosing a Structure
          </Link>{' '}
          for a heap measured against its rivals, and <ModuleLink href="/algorithms/shortest-paths">Algorithms: Shortest Paths</ModuleLink>.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
