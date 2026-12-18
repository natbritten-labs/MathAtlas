import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { BracketDemo } from '@/components/DataStructures/StacksQueues/BracketDemo';
import { RingBufferDemo } from '@/components/DataStructures/StacksQueues/RingBufferDemo';
import { UndoDemo } from '@/components/DataStructures/StacksQueues/UndoDemo';

export default function StacksAndQueuesPage() {
  return (
    <DataStructuresPageLayout slug="stacks-and-queues">
      <PageHeader title="Stacks and Queues">
        <p>
          Most structures promise many operations. These two promise almost nothing: add an item, and remove one. The only question is which one comes out. A stack returns the
          newest item, last in first out, like a pile of plates. A queue returns the oldest, first in first out, like a line at a shop. That one choice decides what each is good
          for, and because they promise so little, both can do everything in constant time.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Matching Brackets">
          <p>
            Every compiler and code editor checks that brackets close in the right order. The innermost open bracket must close first, which is exactly what a stack returns. Type
            any text, or try a preset, and step through.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={520}>
          <BracketDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="bracket matching"
          statement={<>A string of brackets is balanced exactly when the stack check never meets a closer that fails to match the top of the stack, and ends with the stack empty.</>}
        >
          <p>
            In a balanced string, every bracket between an opener and its partner is itself matched in between, so when a closer arrives, everything opened after its partner has
            already been popped: its partner is on top. Conversely, if the check succeeds, each pop pairs a closer with the most recent unmatched opener of the same kind, and pairs
            made this way nest without crossing; an empty stack at the end means nothing is left unpaired.
          </p>
        </TheoremProof>
        <Prose>
          <p>
            The stack is also how programs call functions. Each call pushes a frame holding its local variables and where to return; each return pops one. Alan Turing described
            this in his 1946 design for the ACE computer, with instructions he called BURY and UNBURY, and Friedrich Bauer and Klaus Samelson patented a stack-based way to evaluate
            formulas in 1957. Watching a real call stack grow and shrink is in{' '}
            <ModuleLink href="/how-computers-work/functions-and-the-stack">How Computers Work: Functions and the Stack</ModuleLink>.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="A Queue in a Ring">
          <p>
            A queue in an ordinary array has a problem: removing from the front would shift everything left. Instead, keep the items where they are and move the ends. When the back
            reaches the last slot it wraps round to the first.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={520}>
          <RingBufferDemo />
        </ClientOnly>
        <Prose>
          <p>
            Ring buffers sit wherever one part of a system produces data and another consumes it: keyboard input, network cards, audio playback, and logs that keep only the most
            recent entries. Allowing adds and removes at both ends gives a double-ended queue, or deque, which can act as a stack or a queue as needed.
          </p>
        </Prose>
        <DeepDive title="Stack or queue: two ways to explore" accentColor="cyan">
          <p>
            Graph search keeps a list of places still to visit. Take them from a queue and the search spreads out in rings, nearest first: breadth-first search, which finds the
            shortest routes. Take them from a stack and it plunges down one path until it is stuck, then backs up: depth-first search. The code is otherwise identical. Both run on
            mazes you draw in <ModuleLink href="/algorithms/graph-search">Algorithms: Graph Search</ModuleLink>.
          </p>
          <p>
            A stack also marks a boundary in the theory of computation. A finite machine with one stack can recognise balanced brackets, which no finite machine without memory
            can; with two stacks it can simulate a Turing machine. See <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Undo and Redo">
          <p>
            An editor’s history is a stack: the most recent change is the first undone. Redo needs a second stack to hold what was undone. Make some edits, undo a few, and then
            make a new edit.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={480}>
          <UndoDemo />
        </ClientOnly>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>A stack removes the newest item (last in, first out); a queue removes the oldest (first in, first out).</li>
          <li>Brackets, function calls, undo and depth-first search all need the newest item first, so they use stacks.</li>
          <li>A ring buffer runs a queue in a fixed array in constant time by letting its ends wrap round.</li>
          <li>With both ends open, the same ring is a deque, usable as either.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/data-structures/linked-lists" className={LINK}>
            Linked Lists
          </Link>{' '}
          for another way to build both, and{' '}
          <Link href="/data-structures/heaps-and-priority-queues" className={LINK}>
            Heaps and Priority Queues
          </Link>{' '}
          for a queue that serves the most urgent item first.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
