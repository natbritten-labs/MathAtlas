import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { WorkloadDemo } from '@/components/DataStructures/Choosing/WorkloadDemo';
import { ContractDemo } from '@/components/DataStructures/Choosing/ContractDemo';
import { SegmentTreeDemo } from '@/components/DataStructures/Choosing/SegmentTreeDemo';

const ROWS: { name: string; href: string; cells: [string, string, string]; ordered: boolean }[] = [
  { name: 'Unsorted array', href: '/data-structures/dynamic-arrays', cells: ['1', 'n', 'n'], ordered: false },
  { name: 'Sorted array', href: '/data-structures/arrays-and-memory', cells: ['n', 'log n', '1'], ordered: true },
  { name: 'Linked list', href: '/data-structures/linked-lists', cells: ['1', 'n', 'n'], ordered: false },
  { name: 'Hash table', href: '/data-structures/hash-tables', cells: ['1 *', '1 *', 'n'], ordered: false },
  { name: 'Balanced tree', href: '/data-structures/balanced-trees', cells: ['log n', 'log n', 'log n'], ordered: true },
  { name: 'Binary heap', href: '/data-structures/heaps-and-priority-queues', cells: ['log n', 'n', 'log n'], ordered: false },
];

export default function ChoosingPage() {
  return (
    <DataStructuresPageLayout slug="choosing-a-structure">
      <PageHeader title="Choosing a Structure">
        <p>
          No data structure is best. Each one makes some operations cheap by making others expensive, so the right choice depends on what your program does most, and on how much data it holds.
          The method is always the same: list the operations, guess how often each happens, and compare the costs. Here you can measure them.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Build a Workload">
          <p>Mix five operations in any proportion. All six structures then run the same thousand operations, and the bars show how many steps each needed.</p>
        </SectionHeader>
        <ClientOnly minHeight={900}>
          <WorkloadDemo />
        </ClientOnly>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[340px] text-left text-sm">
            <caption className="px-3 pb-2 pt-3 text-left text-xs text-muted-foreground">
              Steps for each operation on n items, up to a constant factor. An asterisk marks an average over random hashing.
            </caption>
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Structure</th>
                <th className="px-2 py-2 font-medium">Insert</th>
                <th className="px-2 py-2 font-medium">Search</th>
                <th className="px-2 py-2 font-medium">Remove min</th>
                <th className="px-2 py-2 font-medium">In order?</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.name} className="border-t border-border">
                  <th scope="row" className="px-3 py-2 font-normal">
                    <Link href={r.href} className={LINK}>
                      {r.name}
                    </Link>
                  </th>
                  {r.cells.map((c, j) => (
                    <td key={j} className="whitespace-nowrap px-2 py-2 font-mono text-xs">
                      {c}
                    </td>
                  ))}
                  <td className="px-2 py-2 text-xs">{r.ordered ? 'yes' : 'no'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Prose>
          <p>
            A few rules of thumb survive most measurements. Start with a dynamic array; for small collections its scan is hard to beat. Use a hash table to look things up by key. Use a balanced
            tree when you also need order, such as ranges or the next key. Use a heap when you only ever want the smallest item. Then measure, because counts of steps leave out the{' '}
            <ModuleLink href="/how-computers-work">memory hierarchy</ModuleLink>.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="The Contract and the Code">
          <p>
            “Queue” names a promise: what goes in first comes out first. A ring buffer and a pair of stacks can both keep it. Drive each implementation by hand, then run the random test on all
            of them. One has a bug.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={680}>
          <ContractDemo />
        </ClientOnly>
        <Prose>
          <p>
            A promise without an implementation is an <strong>abstract data type</strong>, an idea Barbara Liskov and Stephen Zilles set out in 1974. Programs that rely only on the promise can
            swap one implementation for a faster one without changing another line. It also gives a way to find bugs: run the fast version beside a slow, obviously correct one on random
            operations, and compare. Every structure in this module is tested like that.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="One Law, Many Answers">
          <p>
            Sometimes the operation’s algebra chooses the structure. A segment tree stores the combined value of blocks of numbers, so that any range can be answered from a few blocks. Try it
            with six operations.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={640}>
          <SegmentTreeDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="range queries"
          statement={<>If an operation is associative, a segment tree on n ≥ 2 items answers any range query with at most 2⌈log₂ n⌉ stored blocks, and changes one item by rewriting one block on each level.</>}
        >
          <p>
            The range is cut into stored blocks, taken from left to right. Associativity says (a ∘ b) ∘ c = a ∘ (b ∘ c), so combining the blocks’ values in order gives the same result as combining
            the items one by one.
          </p>
          <p>
            On each level at most two blocks are used. If three were, the middle one and one of its neighbours would share a parent lying wholly inside the range, and the parent would have been
            used in their place. The root is used only for the full range, so the ⌈log₂ n⌉ levels below it give at most 2⌈log₂ n⌉ blocks. An item lies in exactly one block of each level, so only those blocks change with it.
          </p>
        </TheoremProof>
        <DeepDive title="Monoids: what one structure can serve" accentColor="cyan">
          <p>
            A set with an associative operation and a neutral element (0 for sums, 1 for products, infinity for minimums, the empty string for joining) is called a monoid. The segment tree never asks
            what the operation is. It needs only those laws, so the same code serves sums, minimums, matrix products and text.
          </p>
          <p>
            The same law lets work be shared out. If grouping does not matter, a list can be cut into pieces, each combined on a different machine, and the results combined. Averages fail, but
            pairs of (sum, count) add up componentwise, and the average is read off at the end. Keeping the right extra information often turns an operation that cannot be split into one that can.
          </p>
        </DeepDive>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>Choose by the mix of operations: list them, weigh them by how often they happen, and compare costs.</li>
          <li>Hash tables are best for look-up by key, heaps for repeatedly taking the minimum, balanced trees when order matters, and arrays for small or append-only data.</li>
          <li>An abstract data type is a contract; any implementation that keeps it can replace another.</li>
          <li>Random operations checked against a simple reference find bugs that hand-picked examples miss.</li>
          <li>Any associative operation can be answered over ranges in about 2 log₂ n steps with a segment tree.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also: <ModuleLink href="/algorithms">Algorithms</ModuleLink> and <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink>.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
