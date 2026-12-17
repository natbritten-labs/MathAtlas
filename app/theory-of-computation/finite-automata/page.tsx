import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DfaBuilderDemo } from '@/components/TheoryOfComputation/FiniteAutomata/DfaBuilderDemo';
import { DivisibilityDemo } from '@/components/TheoryOfComputation/FiniteAutomata/DivisibilityDemo';
import { MinimiseDemo } from '@/components/TheoryOfComputation/FiniteAutomata/MinimiseDemo';

export const metadata: Metadata = {
  title: 'Finite Automata | Theory of Computation | MathAtlas',
  description:
    'Build a deterministic finite automaton by tapping and watch it read words. Divisibility machines whose state is a remainder, and Moore’s minimisation with the merged states coloured by class.',
};

const LINK = 'text-module hover:underline';

export default function FiniteAutomataPage() {
  return (
    <TheoryOfComputationPageLayout slug="finite-automata">
      <PageHeader title="Finite Automata" theme="teal">
        <p>
          A deterministic finite automaton, or DFA, is the simplest machine that reads: a finite set of states, a start state, some accepting states, and for each state and each input
          symbol exactly one arrow to follow. It reads a word one symbol at a time and accepts if it ends in an accepting state. The set of words it accepts is its language. Languages
          recognised this way are called regular. Build some machines, find out what they can count, and shrink them to their smallest form.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Build a Machine"
          theme="teal"
          description={
            <p>
              Choose a tool and tap the diagram: add states, draw arrows on a symbol, mark states accepting (double ring). The transition table under the diagram does the same by
              keyboard. Then type a word and step through it. The yellow state is where the machine is; the list underneath is every word up to length 5 it now accepts.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <DfaBuilderDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The “even number of 1s” machine has two states because two facts are all it needs: even so far, or odd. “Ends in ab” needs three: nothing useful yet, just saw a, just saw ab.
          Designing a DFA means deciding what to remember, and with finitely many states only finitely many different things can be remembered.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Machines That Divide"
          theme="teal"
          description={
            <p>
              Is a binary numeral divisible by 3? The machine reads it left to right and keeps only the remainder so far, one state per remainder. Feed it a numeral and watch r0, r1,
              r2 light up; change the divisor, or switch to decimal.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <DivisibilityDemo />
        </ClientOnly>
        <TheoremProof
          kind="Proposition"
          statement={
            <>
              For every k ≥ 1 and base b ≥ 2, the base-b numerals of multiples of k form a regular language. A DFA with states 0, 1, …, k − 1, start 0, accepting state 0 and arrows
              r → (b·r + d) mod k on each digit d recognises it.
            </>
          }
        >
          <p>
            Write val(w) for the number a numeral w denotes. Appending a digit multiplies by the base and adds the digit:
          </p>
          <Formula>val(wd) = b · val(w) + d.</Formula>
          <p>
            We show by induction on the length of w that after reading w the machine is in state val(w) mod k. For the empty word the machine is in state 0 and val = 0. If it is in
            state r = val(w) mod k after w, then after reading d it is in state (b·r + d) mod k = (b · val(w) + d) mod k = val(wd) mod k. So the machine accepts w exactly when val(w) is
            divisible by k.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The numeral can be as long as you like, far longer than any number the machine could store; it never needs more than k states. The divisibility tests taught in school (by
          3 or 9 in decimal, add the digits) are shortcuts for particular k, and this machine handles every k.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Smallest Machine"
          theme="teal"
          description={
            <p>
              Many machines recognise the same language. Minimisation finds the smallest. States start in two classes, accepting and rejecting; each round splits any class whose members
              disagree about which class some symbol leads to. Slide through the rounds and watch the colours separate, then see the minimal machine in the same colours.
            </p>
          }
        />
        <ClientOnly minHeight={820}>
          <MinimiseDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The six remainders mod 6, accepting 0 and 3, collapse to three classes, {'{'}r0, r3{'}'}, {'{'}r1, r4{'}'} and {'{'}r2, r5{'}'}: the machine was tracking the remainder mod 6
          when only the remainder mod 3 mattered. Two states end in the same class exactly when no suffix tells them apart, and the minimal machine is unique up to renaming its states.
          Why that is, and what it says about languages no finite machine can recognise, is in{' '}
          <Link href="/theory-of-computation/the-limits-of-finite-memory" className={LINK}>
            The Limits of Finite Memory
          </Link>
          .
        </p>
        <DeepDive title="From nerve nets to automata, 1943 to 1959" accentColor="teal">
          <p>
            Finite automata began as a model of the brain. Warren McCulloch and Walter Pitts’s “A logical calculus of the ideas immanent in nervous activity” (Bulletin of Mathematical
            Biophysics, 1943) described networks of idealised neurons that fire or not at each tick of a clock. A network with finitely many neurons has finitely many states. Stephen
            Kleene, in a 1951 research memorandum for the RAND Corporation, asked exactly which input patterns (“events”) such nets can detect and answered with regular expressions; his report was
            published in 1956 as “Representation of events in nerve nets and finite automata”. See{' '}
            <Link href="/theory-of-computation/regular-expressions" className={LINK}>
              Regular Expressions
            </Link>
            .
          </p>
          <p>
            Engineers arrived at the same machines from switching circuits. George Mealy (1955) and Edward Moore (1956) studied sequential machines with outputs; Moore’s
            “Gedanken-experiments on sequential machines”, in the 1956 collection <em>Automata Studies</em>, contains the partition refinement used in the demo. Michael Rabin and Dana
            Scott’s “Finite automata and their decision problems” (IBM Journal of Research and Development, 1959) gave the definition used today, a machine that accepts or rejects
            words, and settled many basic questions about it. John Hopcroft’s 1971 algorithm minimises an n-state machine in time proportional to n log n.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A DFA has finitely many states and one arrow per state and symbol. It accepts a word if reading it ends in an accepting state; its language is the set of words it accepts.</li>
          <li>Designing a DFA means choosing what to remember. Divisibility by k needs only the remainder, so k states handle numerals of any length.</li>
          <li>Moore’s refinement splits classes of states until nothing more splits; each class becomes one state of the minimal DFA, which is unique up to renaming.</li>
          <li>Finite automata grew from McCulloch and Pitts’s nerve nets (1943) and switching circuits, and took their modern form with Rabin and Scott (1959).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/nondeterminism" className={LINK}>
            Nondeterminism
          </Link>{' '}
          for machines that guess,{' '}
          <Link href="/theory-of-computation/regular-expressions" className={LINK}>
            Regular Expressions
          </Link>{' '}
          for the same languages written as patterns, <ModuleLink href="/number-theory">Number Theory</ModuleLink> for remainders, and{' '}
          <ModuleLink href="/algorithms">Algorithms</ModuleLink> for pattern matching in practice.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
