import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FirstMachineDemo } from '@/components/TheoryOfComputation/WhatIsComputation/FirstMachineDemo';
import { RuleTableAdditionDemo } from '@/components/TheoryOfComputation/WhatIsComputation/RuleTableAdditionDemo';
import { HandTuringDemo } from '@/components/TheoryOfComputation/WhatIsComputation/HandTuringDemo';

export const metadata: Metadata = {
  title: 'What Is Computation? | Theory of Computation | MathAtlas',
  description:
    'Hilbert’s Entscheidungsproblem of 1928, rules followed without understanding, and the 1936 answers of Church, Turing and Post. Run a turnstile, add by table lookup and step a Turing machine by hand.',
};

const LINK = 'text-module hover:underline';

export default function WhatIsComputationPage() {
  return (
    <TheoryOfComputationPageLayout slug="what-is-computation">
      <PageHeader title="What Is Computation?" theme="teal">
        <p>
          In 1928 David Hilbert and Wilhelm Ackermann asked for a mechanical method that would take any statement of logic and decide, in finitely many steps, whether it is valid. To
          answer “no such method exists”, someone first had to say exactly what a mechanical method is. In 1936 Alonzo Church, Alan Turing and Emil Post each did, and the answer was no.
          Their definitions all come down to the same thing: a procedure is mechanical when it can be carried out by following fixed rules, one small step at a time, with no insight
          needed. The machines below work that way, from a turnstile up to a Turing machine.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Machine with Two States"
          theme="teal"
          description={
            <p>
              A coin-operated turnstile is either locked or open. Tap its inputs and follow the yellow state. Then switch to the vending machine, whose state is the credit so far. Both are
              finite automata: a fixed set of states, and one arrow per state for each input.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <FirstMachineDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Neither machine knows how many coins it has ever taken. Everything it will ever do depends only on which state it is in now, so its memory is limited to a fixed number of
          states. That limit is studied in{' '}
          <Link href="/theory-of-computation/finite-automata" className={LINK}>
            Finite Automata
          </Link>{' '}
          and{' '}
          <Link href="/theory-of-computation/the-limits-of-finite-memory" className={LINK}>
            The Limits of Finite Memory
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Following Rules Without Understanding"
          theme="teal"
          description={
            <p>
              Here is how you add two binary numbers when you are not allowed to think about what they mean. Look at the two digits in the current column and the carry, find the one row
              of the table that matches, write its digit and carry its carry. Press Step and watch the yellow row.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <RuleTableAdditionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Eight rules add numbers of any length. A clerk with no idea of arithmetic could do it, and so can a circuit: an electronic adder is this table built from logic gates, one copy
          per column. This is the sense of “mechanical” that Hilbert’s question needed made precise. The steps are finite and local, the rules are fixed in advance, and nothing is left to
          judgement.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Turing Machine by Hand"
          theme="teal"
          description={
            <p>
              Turing’s machine adds one thing the turnstile lacks: an unbounded tape it can read, write and move along. Step it by hand. Each step looks up one rule, for the current
              state and the symbol under the head, and does what the rule says: write, move one cell, change state.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <HandTuringDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Turing modelled his machine on a person computing with pencil and paper: a finite state of mind, a finite set of symbols, attention on one square at a time. He argued that
          anything such a person can do by rule, a machine of this kind can do. Building more of them, and measuring what extra tapes buy, is in{' '}
          <Link href="/theory-of-computation/turing-machines" className={LINK}>
            Turing Machines
          </Link>
          ; why every reasonable definition of “mechanical” gives the same class of functions is in{' '}
          <Link href="/theory-of-computation/the-church-turing-thesis" className={LINK}>
            The Church–Turing Thesis
          </Link>
          .
        </p>
        <TheoremProof
          name="Church 1936; Turing 1936"
          statement={<>There is no algorithm that decides, for every sentence of first-order logic, whether it is valid. Hilbert and Ackermann’s Entscheidungsproblem has no solution.</>}
        >
          <p>
            Turing’s route goes through machines. First, no machine can decide, for every machine M and input x, whether M halts on x: a decider could be turned against itself, which
            is the diagonal argument in{' '}
            <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
              The Halting Problem
            </Link>
            .
          </p>
          <p>
            Second, from M and x one can write down, mechanically, a sentence φ<sub>M,x</sub> of first-order logic whose axioms describe the tape, the head and the rules of M started on x,
            and whose conclusion says “at some time M is in a halting configuration”. The sentence is valid exactly when M halts on x.
          </p>
          <p>
            So an algorithm deciding validity would decide halting: build φ<sub>M,x</sub> and ask. Since halting cannot be decided, neither can validity.
          </p>
        </TheoremProof>
        <DeepDive title="Hilbert’s question and the answers of 1936" accentColor="teal">
          <p>
            The Entscheidungsproblem (German for “decision problem”) was posed in David Hilbert and Wilhelm Ackermann’s textbook <em>Grundzüge der theoretischen Logik</em> (1928), which
            called it the main problem of mathematical logic. A positive answer would have turned every question that can be stated in logic into a calculation. In 1931 Kurt Gödel
            showed that any consistent formal system strong enough for arithmetic leaves some true statements unprovable; see{' '}
            <ModuleLink href="/logic/incompleteness">Logic: Gödel &amp; Incompleteness</ModuleLink>. That made a decision procedure for arithmetic unlikely, but the question for pure logic
            stayed open, and no one had a precise notion of “procedure” with which to answer it.
          </p>
          <p>
            Three definitions appeared in 1936. Alonzo Church, in “An unsolvable problem of elementary number theory” (American Journal of Mathematics) and “A note on the
            Entscheidungsproblem” (Journal of Symbolic Logic), used functions definable in his λ-calculus (see{' '}
            <Link href="/theory-of-computation/lambda-calculus" className={LINK}>
              The Lambda Calculus
            </Link>
            ). Alan Turing, in “On computable numbers, with an application to the Entscheidungsproblem” (Proceedings of the London Mathematical Society, submitted May 1936), used his
            machines; on reading Church’s paper he added an appendix proving the two definitions equivalent. Emil Post’s three-page “Finite combinatory processes, formulation 1” (Journal
            of Symbolic Logic, 1936) described a worker moving along a row of boxes, marking and unmarking them by a fixed list of instructions, close to Turing’s machine and found
            independently.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Hilbert and Ackermann’s Entscheidungsproblem (1928) asked for a mechanical way to decide every statement of first-order logic.</li>
          <li>A procedure is mechanical when it is fixed rules applied one small step at a time: the turnstile, the addition table and the Turing machine all work this way.</li>
          <li>A finite automaton remembers only its current state; a Turing machine adds an unbounded tape and becomes as powerful as any known model of computation.</li>
          <li>Church and Turing (1936) defined computation precisely and proved that no algorithm decides validity in first-order logic. Post reached a similar model the same year.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/finite-automata" className={LINK}>
            Finite Automata
          </Link>{' '}
          for machines with fixed memory,{' '}
          <Link href="/theory-of-computation/turing-machines" className={LINK}>
            Turing Machines
          </Link>{' '}
          for the general model, <ModuleLink href="/logic">Logic</ModuleLink> for Gödel’s theorems, and{' '}
          <ModuleLink href="/p-versus-np/what-is-a-computation">P versus NP: What Is a Computation?</ModuleLink> for computation measured by its cost.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
