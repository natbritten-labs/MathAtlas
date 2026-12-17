import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { MachineEditorDemo } from '@/components/TheoryOfComputation/TuringMachines/MachineEditorDemo';
import { SpaceTimeDemo } from '@/components/TheoryOfComputation/TuringMachines/SpaceTimeDemo';
import { TwoTapesDemo } from '@/components/TheoryOfComputation/TuringMachines/TwoTapesDemo';

export const metadata: Metadata = {
  title: 'Turing Machines | Theory of Computation | MathAtlas',
  description:
    'A tape, a head and a table of rules. Edit and run machines that increment binary numbers, check palindromes, add and copy, watch whole runs as space-time diagrams, and measure what a second tape saves.',
};

const LINK = 'text-module hover:underline';

export default function TuringMachinesPage() {
  return (
    <TheoryOfComputationPageLayout slug="turing-machines">
      <PageHeader title="Turing Machines" theme="teal">
        <p>
          In 1936 Alan Turing, aged 23, set out to say exactly what a person computing with pencil and paper can do. His answer, in “On computable numbers, with an application to the
          Entscheidungsproblem”, was a machine with a tape of squares, a head that reads and writes one square at a time, and a finite table of rules. Each rule says: in this state,
          reading this symbol, write that symbol, move one square left or right, and change to that state. Nothing else is allowed, and nothing else turns out to be needed.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Run and Edit a Machine"
          theme="teal"
          description={
            <p>
              Pick a machine or write your own. Step it and watch the head (yellow) move along the tape (sky blue symbols), while the state diagram lights up the current state and the
              rule about to fire. Edit any rule and the machine restarts with your change.
            </p>
          }
        />
        <ClientOnly minHeight={900}>
          <MachineEditorDemo />
        </ClientOnly>
        <Formula>δ(state, symbol read) = (next state, symbol to write, move L or R)</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A machine is its rule table δ: finitely many states, finitely many symbols, and at most one rule for each pair. It starts in its start state with the input on the tape and
          blanks everywhere else, and halts when no rule applies. The tape is unbounded, but at every moment only finitely many squares are not blank, so a run is a sequence of
          finite snapshots, each determined by the one before. The binary increment machine is the carrying you learned at school: walk to the last digit, then turn trailing 1s into
          0s until a 0 or a blank can become 1.
        </p>
        <DeepDive title="Turing’s analysis of a human computer" accentColor="teal">
          <p>
            Section 9 of Turing’s paper argues for the definition rather than just stating it. A person computing writes symbols on paper, which can be cut into a tape of squares. They
            can only distinguish finitely many symbols, since symbols too alike would be confused, and only take in a few squares at a glance. Their “state of mind” changes as they
            work, but only finitely many states can matter, again because states too alike would be confused. Any step they take changes one observed square, shifts attention a
            bounded distance, and changes state. A machine can do each of these things, so a machine can do whatever the person can.
          </p>
          <p>
            The paper itself works with machines that never halt and print the binary digits of a real number. A number is computable if some machine prints its digits for ever,
            and Turing showed π, e and every real algebraic number are, while most real numbers are not: there are only countably many machines. The halting version used today came
            later; see{' '}
            <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
              The Halting Problem
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Whole Run at a Glance"
          theme="teal"
          description={
            <p>
              Stack the tape after every step, time running down the page, and a run becomes a picture. The palindrome machine zig-zags across a shrinking word; the copy machine
              carries every 1 to the far end on its own. The chart counts steps for inputs of every size from 1 to 12.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <SpaceTimeDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The step count as a function of the input size is the machine’s running time. Increment and addition take time proportional to n; palindromes and copying, on one tape, take
          time proportional to n². How running time depends on the model, and which problems need more than polynomial time, is the subject of{' '}
          <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>. This module asks the prior question: what can be computed at all, given any amount of
          time.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="What a Second Tape Buys"
          theme="teal"
          description={
            <p>
              A two-tape machine copies the word to its second tape (violet), then reads the first tape forwards and the second backwards, comparing. Slide n and compare its steps
              with the one-tape machine’s and with a one-tape simulation of the two-tape machine (orange).
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <TwoTapesDemo />
        </ClientOnly>
        <Theorem name="Hartmanis and Stearns, 1965" accent="teal">
          For every k-tape Turing machine M there is a one-tape machine that computes the same function, and if M halts within t(n) steps on inputs of length n, the one-tape machine
          halts within O(t(n)²) steps.
        </Theorem>
        <Proof accent="teal">
          <p>
            Give the single tape 2k tracks: track 2i holds the contents of tape i, and track 2i + 1 is blank except for one mark under the position of head i. (A tape with tracks is a
            tape with a larger alphabet: each square holds a 2k-tuple of symbols.) To simulate one step of M, sweep from the leftmost head mark to the rightmost, remembering in the
            finite state the symbol under each mark; now the state knows what M reads, hence which rule fires. Sweep back, writing the new symbols and moving each mark one square.
          </p>
          <p>
            After t steps no head of M has moved more than t squares from where it started, so the marks are at most 2t squares apart and each simulated step costs O(t) moves. Over t
            simulated steps that is O(t²). The machine halts in an accepting state exactly when M does.
          </p>
        </Proof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The palindrome example shows the quadratic loss is sometimes unavoidable: every one-tape machine that recognises palindromes needs on the order of n² steps on some inputs, a
          crossing-sequence argument due to F. C. Hennie (1965). Extra tapes, extra heads, two-dimensional tapes, tapes infinite in one direction only, and nondeterminism all change
          the running time and nothing else. That robustness is the first piece of evidence for the{' '}
          <Link href="/theory-of-computation/the-church-turing-thesis" className={LINK}>
            Church–Turing thesis
          </Link>
          .
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A Turing machine is a finite rule table acting on an unbounded tape through one head: read, write, move one square, change state. It halts when no rule applies.</li>
          <li>Turing (1936) derived the definition from what a person following rules with pencil and paper can do: finitely many symbols, finitely many states, local steps.</li>
          <li>A run is a sequence of snapshots; stacked in time, it shows the algorithm. Step counts as a function of input size are running times.</li>
          <li>Extra tapes save time, at most a square factor, but compute nothing new: one tape can simulate any number of them.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/universal-machines" className={LINK}>
            Universal Machines
          </Link>{' '}
          for one machine that runs all the others, <Link href="/theory-of-computation/the-busy-beaver" className={LINK}>The Busy Beaver</Link> for how long small machines can run,{' '}
          <ModuleLink href="/p-versus-np/what-is-a-computation">P versus NP: What Is a Computation?</ModuleLink> for machines as a measure of cost, and{' '}
          <ModuleLink href="/collatz-conjecture/collatz-and-the-busy-beaver">Collatz Conjecture: Collatz and the Busy Beaver</ModuleLink>.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
