import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ListDemo } from '@/components/DataStructures/LinkedLists/ListDemo';
import { InsertRaceDemo } from '@/components/DataStructures/LinkedLists/InsertRaceDemo';
import { FloydDemo } from '@/components/DataStructures/LinkedLists/FloydDemo';

export default function LinkedListsPage() {
  return (
    <DataStructuresPageLayout slug="linked-lists">
      <PageHeader title="Linked Lists">
        <p>
          An array’s order is its memory order. A linked list gives that up: each item lives wherever there was room, and carries the address of the next one. Order comes from
          pointers alone, so inserting in the middle rewrites a pointer instead of moving anything. Allen Newell, Cliff Shaw and Herbert Simon built lists like this into their
          Information Processing Language in 1955–56, for programs that reasoned with symbols, and they became the backbone of Lisp.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Order From Pointers">
          <p>
            The top row is the list as a program sees it; the grid is the memory it actually occupies. Insert or delete at a position and watch which cells are visited and which
            pointer changes.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <ListDemo />
        </ClientOnly>
        <Prose>
          <p>
            The cost has two parts. Rewiring is constant: two pointer writes for an insert, one for a delete. Getting there is not: with only a pointer to the head, reaching
            position k means following k pointers. So a list is fast exactly when the program already holds a pointer to the place it wants to change, as a queue does at its
            ends, or an editor does at its cursor.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Why Arrays Usually Win">
          <p>
            On paper, inserting into the middle of an array and of a list are both linear. On a real machine they are not equal, because of the cache from{' '}
            <Link href="/data-structures/arrays-and-memory" className={LINK}>
              Arrays and Memory
            </Link>
            . Slide the insertion point and the size.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={540}>
          <InsertRaceDemo />
        </ClientOnly>
        <Prose>
          <p>
            Shifting an array streams through memory, so each 64-byte block serves several items. Walking a list whose nodes were allocated at different times jumps to a new
            block at nearly every step. Bjarne Stroustrup, who designed C++, made this point in a 2012 talk with a benchmark that inserts random numbers into their
            sorted places and then removes them at random: the vector beat the list, mostly because finding each place means walking the list. Lists still earn their place where pointers into the middle are already held, and in structures built from them: the chains of a
            hash table, the adjacency lists of a graph, and the free lists of a memory allocator.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="A Tortoise and a Hare">
          <p>
            A bug can make a list’s last node point back into its middle. Then following pointers never reaches the end. Can a program notice, with a fixed amount of memory?
            Step two pointers at different speeds.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <FloydDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="Floyd’s cycle detection"
          statement={
            <>
              If following pointers from the head gives a tail of μ nodes and then a loop of λ, a pointer moving one node per step and another moving two meet within μ + λ
              steps. Restarting one at the head and moving both one step at a time, they next meet exactly at the start of the loop.
            </>
          }
        >
          <p>
            Once both are in the loop, the hare is some distance d behind the tortoise, counting round the loop, and each step shrinks d by one, so they meet within λ more steps of
            the tortoise entering. Say they meet after i steps. The hare has gone 2i and the tortoise i, so the extra i is a whole number of laps: i is a multiple of λ.
          </p>
          <p>
            Now one pointer starts at the head and the other at the meeting point, i steps along. After μ more steps the first is at the loop’s start; the second has gone i + μ
            steps from the head, which is the start of the loop plus a whole number of laps. So they meet there, for the first time.
          </p>
        </TheoremProof>
        <DeepDive title="From lists to factoring" accentColor="cyan">
          <p>
            Donald Knuth credited the method to Robert Floyd in 1969, in volume 2 of The Art of Computer Programming; Floyd seems never to have published it himself. It works for
            any sequence x, f(x), f(f(x)), … on a finite set, which must eventually repeat, and the picture of a tail running into a loop is why it is called a rho, after the Greek
            letter ρ.
          </p>
          <p>
            John Pollard used it in 1975 to factor numbers: iterate x ↦ x² + 1 modulo n, and the sequence modulo an unknown prime factor p starts repeating after about √p steps,
            which a greatest common divisor with n detects. Richard Brent’s 1980 variant, also run above, teleports the tortoise to the hare at powers of two and follows fewer
            pointers. See <ModuleLink href="/cryptography">Cryptography</ModuleLink> for why the difficulty of factoring matters.
          </p>
        </DeepDive>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>A linked list stores each item with a pointer to the next; order comes from the pointers, not from memory.</li>
          <li>Inserting or deleting at a known node is constant time, but reaching position k takes k steps.</li>
          <li>Scattered nodes miss the cache at nearly every step, so arrays usually beat lists in practice, even for inserts.</li>
          <li>Floyd’s tortoise and hare finds a cycle, where it starts and how long it is, using two pointers and no extra memory.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/data-structures/stacks-and-queues" className={LINK}>
            Stacks and Queues
          </Link>{' '}
          for the structures lists are most often used to build, and{' '}
          <Link href="/data-structures/hash-tables" className={LINK}>
            Hash Tables
          </Link>{' '}
          for lists as chains.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
