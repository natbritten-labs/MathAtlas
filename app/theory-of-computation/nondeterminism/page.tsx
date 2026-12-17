import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { NfaRunDemo } from '@/components/TheoryOfComputation/Nondeterminism/NfaRunDemo';
import { SubsetConstructionDemo } from '@/components/TheoryOfComputation/Nondeterminism/SubsetConstructionDemo';
import { BlowupDemo } from '@/components/TheoryOfComputation/Nondeterminism/BlowupDemo';

export const metadata: Metadata = {
  title: 'Nondeterminism | Theory of Computation | MathAtlas',
  description:
    'Run a nondeterministic automaton as a set of live states, convert it to a DFA by Rabin and Scott’s subset construction step by step, and measure the 2ⁿ blow-up for “the n-th symbol from the end is 1”.',
};

const LINK = 'text-module hover:underline';

export default function NondeterminismPage() {
  return (
    <TheoryOfComputationPageLayout slug="nondeterminism">
      <PageHeader title="Nondeterminism" theme="teal">
        <p>
          A nondeterministic finite automaton, or NFA, may have several arrows on the same symbol out of one state, or none, and may have ε-arrows that it can follow without reading
          anything. It accepts a word if some way of making the choices ends in an accepting state. It looks like a machine that guesses correctly, and that makes NFAs much easier to
          design. But NFAs recognise no more languages than DFAs do: the subset construction turns any NFA into a DFA. The price can be exponentially many states.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Many States at Once"
          theme="teal"
          description={
            <p>
              Rather than guess, track every state the machine could be in. Each symbol moves every live state along every matching arrow, then along ε-arrows. Step through a word and
              watch the yellow set of live states grow and shrink.
            </p>
          }
        />
        <ClientOnly minHeight={780}>
          <NfaRunDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          For “the third symbol from the end is 1”, the start state q0 never leaves, and every 1 it reads starts a new guess that this 1 is the one. The guess survives in q1, q2, q3
          for exactly three steps, so the live set records which of the last three symbols were 1s. No branch has to be lucky, because all of them are followed.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Subset Construction"
          theme="teal"
          description={
            <p>
              The live sets are the states of a DFA. Start from the set the NFA begins in and call it A. Each step takes the next set, works out where it goes on each symbol, and gives a
              new letter to any set not seen before. Orange states are found but not yet processed.
            </p>
          }
        />
        <ClientOnly minHeight={860}>
          <SubsetConstructionDemo />
        </ClientOnly>
        <TheoremProof
          name="Rabin and Scott, 1959"
          statement={<>For every NFA with n states there is a DFA with at most 2ⁿ states that accepts the same language.</>}
        >
          <p>
            Let the NFA have states Q, start q<sub>0</sub>, accepting set F and transitions δ, and write E(S) for the set of states reachable from S by ε-arrows (S included). Define a DFA whose
            states are subsets of Q, with start state E({'{'}q<sub>0</sub>{'}'}), and
          </p>
          <Formula>Δ(S, a) = E( ⋃ over q ∈ S of δ(q, a) ),</Formula>
          <p>
            and let a subset be accepting when it contains a state of F. By induction on the length of a word w, the DFA’s state after reading w is exactly the set of NFA states that
            some run on w can reach: true for the empty word by the choice of start, and Δ extends every run by one symbol and then by any ε-arrows. So the DFA accepts w iff some run
            of the NFA ends in F, iff the NFA accepts w. There are 2ⁿ subsets of Q, so at most 2ⁿ states.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Price of Determinism"
          theme="teal"
          description={
            <p>
              Is the 2ⁿ real? For “the n-th symbol from the end is 1”, an NFA needs n + 1 states. The page builds the DFA by the subset construction for each n and then minimises it.
              The teal bars are the NFA, the violet bars the DFA, on a scale that doubles at each line.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <BlowupDemo />
        </ClientOnly>
        <TheoremProof statement={<>Every DFA for “the n-th symbol from the end is 1” over {'{'}0, 1{'}'} has at least 2ⁿ states.</>}>
          <p>
            Take two different words u and v of length n, and let position i be the first place they differ, say u has 1 there and v has 0. Append any i − 1 symbols, for instance 0
            <sup>i−1</sup>. In uz and vz the n-th symbol from the end is the symbol at position i, so uz is in the language and vz is not.
          </p>
          <p>
            A DFA that reached the same state after u and after v would give uz and vz the same answer, since it reads the same z from the same state. So the 2ⁿ words of length n
            lead to 2ⁿ different states.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The demo confirms the theorem for each n it measures: the subset construction builds exactly 2ⁿ states and minimisation removes none. The argument, that distinguishable
          prefixes need different states, is the Myhill–Nerode idea, taken further in{' '}
          <Link href="/theory-of-computation/the-limits-of-finite-memory" className={LINK}>
            The Limits of Finite Memory
          </Link>
          .
        </p>
        <DeepDive title="Rabin, Scott, and guessing machines" accentColor="teal">
          <p>
            Michael Rabin and Dana Scott wrote “Finite automata and their decision problems” during the summer of 1957, working at IBM’s research centre; it appeared in the IBM Journal of Research and
            Development in 1959. Besides the subset construction, it showed that whether an automaton accepts any word, finitely many words or infinitely many can all be decided, and
            it introduced machines with several choices at once. They shared the 1976 Turing Award for the paper, cited for introducing the idea of nondeterministic machines.
          </p>
          <p>
            Nondeterminism turned out to matter far beyond automata. For finite automata it changes only the size: every NFA has an equivalent DFA. For Turing machines with a time
            limit, whether guessing helps is the P versus NP question, which asks whether every problem whose solutions can be checked quickly can also be solved quickly. See{' '}
            <ModuleLink href="/p-versus-np">P versus NP</ModuleLink> and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>. For pushdown automata it
            changes the power: some languages need a guessing stack machine (see{' '}
            <Link href="/theory-of-computation/grammars-and-stacks" className={LINK}>
              Grammars and Stacks
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>An NFA can have several arrows or ε-arrows to choose from, and accepts if some choice leads to acceptance.</li>
          <li>Running an NFA means tracking the set of live states; those sets are the states of an equivalent DFA (Rabin and Scott, 1959).</li>
          <li>The subset construction can need 2ⁿ states for an n-state NFA, and for “the n-th symbol from the end is 1” no DFA does better, as measured here and proved by distinguishing words.</li>
          <li>Guessing adds nothing to the power of finite automata. For time-bounded Turing machines whether it helps is the open P versus NP question.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/finite-automata" className={LINK}>
            Finite Automata
          </Link>{' '}
          for deterministic machines and minimisation,{' '}
          <Link href="/theory-of-computation/regular-expressions" className={LINK}>
            Regular Expressions
          </Link>{' '}
          for the NFAs that patterns compile to, and <ModuleLink href="/p-versus-np">P versus NP</ModuleLink> for nondeterminism with a clock.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
