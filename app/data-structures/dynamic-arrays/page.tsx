import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PushDemo } from '@/components/DataStructures/DynamicArrays/PushDemo';
import { AccountingDemo } from '@/components/DataStructures/DynamicArrays/AccountingDemo';
import { ShrinkDemo } from '@/components/DataStructures/DynamicArrays/ShrinkDemo';

export default function DynamicArraysPage() {
  return (
    <DataStructuresPageLayout slug="dynamic-arrays">
      <PageHeader title="Dynamic Arrays and Amortised Cost">
        <p>
          An array has a fixed size, because the memory after it may belong to something else. A list in Python, a vector in C++ or an ArrayList in Java grows anyway. The trick
          is to allocate more room than needed and, when it runs out, move everything to a bigger block. Copying everything sounds slow. It is slow, occasionally, and this lesson
          shows why the average stays constant, with three ways of proving it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Doubling When Full">
          <p>Push items one at a time. When the block is full, the array allocates one twice as big and copies every item across. Watch the cost of each push and the running average.</p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <PushDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="the aggregate method"
          statement={<>Starting from an empty array of capacity 1 that doubles when full, any n pushes cost at most 3n in total: an amortised cost of 3 per push.</>}
        >
          <p>
            Each push writes one item: n writes in all. Copies happen when the size reaches a power of two, and copy that many items, so the copies total 1 + 2 + 4 + … + 2ᵏ,
            where 2ᵏ &lt; n. A sum of doubling terms is less than twice its last term, so the copies total less than 2n. With the writes, the cost is less than 3n.
          </p>
        </TheoremProof>
        <Prose>
          <p>
            “Amortised” is a guarantee about sequences, not about single operations. Any one push may cost n, but no sequence of n pushes costs more than 3n. That is weaker than
            a worst case for every push (a program that must answer within a microsecond, every time, cannot use this array as it is) and stronger than an average over random
            inputs, because it holds for every sequence. Robert Tarjan set out the methods for proving such bounds in 1985, in “Amortized Computational Complexity”.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="A Bank and a Potential">
          <p>
            Two more proofs of the same fact. In the accounting method, every push pays a fixed fee and the change goes into a bank that pays for copies later. In the potential
            method, the bank balance becomes a function Φ of the array’s state. Change the growth factor and see what it costs in copies and in unused memory.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <AccountingDemo />
        </ClientOnly>
        <Formula>amortised cost = actual cost + Φ(after) − Φ(before), with Φ = 2 · size − capacity</Formula>
        <Prose>
          <p>
            The potential method is the bank written as algebra. If Φ starts at zero (or at least ends no lower than it starts), the amortised costs add up to at least the actual
            costs, because the changes in Φ cancel in the sum. For doubling, every push has amortised cost exactly 3: a cheap push costs 1 and raises Φ by 2; a push that copies s
            items costs s + 1 and lowers Φ by s − 2.
          </p>
        </Prose>
        <DeepDive title="The same methods elsewhere: counters, queues and splay trees" accentColor="cyan">
          <p>
            Incrementing a binary counter can flip many bits (0111 → 1000 flips four), but n increments flip fewer than 2n bits in all: bit k flips every 2ᵏ increments, and
            n + n/2 + n/4 + … &lt; 2n. With Φ = the number of 1 bits, each increment has amortised cost 2, because it sets exactly one bit and every bit it clears was paid for when
            it was set.
          </p>
          <p>
            A queue built from two stacks moves items from one stack to the other only when the second is empty, so each item is moved once: amortised constant time per
            operation. That queue is one of the implementations checked in{' '}
            <Link href="/data-structures/choosing-a-structure" className={LINK}>
              Choosing a Structure
            </Link>
            . Splay trees (Sleator and Tarjan, 1985) move each key they touch to the root and have no balance rule at all, yet a potential based on the logarithms of subtree sizes
            proves O(log n) amortised time per operation.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Shrinking Without Thrashing">
          <p>
            An array that only grows wastes memory after items are removed, so it should shrink too. The obvious rule, halve when half empty, has a flaw that an adversary can find.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={520}>
          <ShrinkDemo />
        </ClientOnly>
        <Prose>
          <p>
            The fix is hysteresis: grow at full, shrink at a quarter. After any resize the array is about half full, so it takes many cheap operations to reach either trigger, and
            those operations pay for the next resize. The same idea keeps a thermostat from switching on and off every second.
          </p>
        </Prose>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>A dynamic array allocates spare room and copies into a block twice as big when it fills: some pushes are expensive, but n pushes cost under 3n.</li>
          <li>Amortised cost bounds the total over any sequence; the aggregate, accounting and potential methods are three ways to prove it.</li>
          <li>Any growth factor g &gt; 1 gives constant amortised cost, at most 1 + g/(g − 1); smaller factors waste less memory and copy more.</li>
          <li>Shrinking at half full thrashes on alternating pushes and pops; shrinking at a quarter keeps the cost constant.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/data-structures/hash-tables" className={LINK}>
            Hash Tables
          </Link>
          , which resize by the same rule, and <ModuleLink href="/algorithms/measuring-speed">Algorithms: Measuring Speed</ModuleLink> for reading growth rates off measured counts.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
