import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MyhillNerodeDemo } from '@/components/TheoryOfComputation/LimitsOfFiniteMemory/MyhillNerodeDemo';
import { PumpingGameDemo } from '@/components/TheoryOfComputation/LimitsOfFiniteMemory/PumpingGameDemo';
import { EveryDfaDemo } from '@/components/TheoryOfComputation/LimitsOfFiniteMemory/EveryDfaDemo';

export const metadata: Metadata = {
  title: 'The Limits of Finite Memory | Theory of Computation | MathAtlas',
  description:
    'Myhill–Nerode’s distinguishing suffixes found live, the pumping lemma as a game against a machine you build, and aⁿbⁿ defeating every one of the million DFAs with four states.',
};

const LINK = 'text-module hover:underline';

export default function LimitsOfFiniteMemoryPage() {
  return (
    <TheoryOfComputationPageLayout slug="the-limits-of-finite-memory">
      <PageHeader title="The Limits of Finite Memory" theme="teal">
        <p>
          A finite automaton can count up to a fixed number and no further. So the language aⁿbⁿ (some a’s followed by the same number of b’s) should be out of reach: checking it
          means remembering how many a’s there were, and there could be any number. This lesson makes that intuition exact in three ways: by counting what a machine is forced to
          tell apart, by catching a machine you build in a loop, and by testing every small machine there is.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="What a Machine Must Tell Apart"
          theme="teal"
          description={
            <p>
              Two prefixes are distinguishable if some suffix puts one of them in the language and the other out. A DFA must be in different states after reading them. The page
              collects prefixes that are pairwise distinguishable, shortest first; tap two to see the suffix that separates them.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <MyhillNerodeDemo />
        </ClientOnly>
        <TheoremProof
          name="Myhill 1957, Nerode 1958"
          statement={
            <>
              Call prefixes x and y equivalent for a language L if for every word z, xz ∈ L exactly when yz ∈ L. Then L is regular if and only if there are finitely many equivalence
              classes, and the number of classes is the number of states of the smallest DFA for L (counting a dead state).
            </>
          }
        >
          <p>
            If a complete DFA for L reaches the same state after x and after y, then it gives xz and yz the same answer for every z, so x and y are equivalent. Hence a DFA with k states
            has at most k classes: inequivalent prefixes need different states.
          </p>
          <p>
            Conversely, if there are finitely many classes, build a DFA whose states are the classes: start at the class of the empty word, go from the class of x on symbol a to the
            class of xa (well defined, because equivalent x and y give equivalent xa and ya), and accept at the classes of words in L. After reading w it is in the class of w, so it
            accepts exactly L, with as many states as classes.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          For aⁿbⁿ the prefixes a, aa, aaa, … are pairwise distinguishable (aⁱ and aʲ are separated by the suffix bⁱ), so there are infinitely many classes and the language is not
          regular. For “ends in ab” the count stops at three, matching the three-state machine in{' '}
          <Link href="/theory-of-computation/finite-automata" className={LINK}>
            Finite Automata
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Pumping Game"
          theme="teal"
          description={
            <p>
              Build a machine that you claim recognises aⁿbⁿ (or balanced brackets). The page has a strategy that works against any machine: feed it aᵖbᵖ with p its number of states,
              find the state it repeats while reading the a’s, and pump the loop in violet. Add states and arrows to resist; the strategy adapts.
            </p>
          }
        />
        <ClientOnly minHeight={800}>
          <PumpingGameDemo />
        </ClientOnly>
        <TheoremProof
          name="the pumping lemma"
          statement={
            <>
              If L is recognised by a DFA with p states, then every word w ∈ L with at least p symbols can be split as w = xyz with y non-empty and |xy| ≤ p, so that xyⁱz ∈ L for every
              i ≥ 0.
            </>
          }
        >
          <p>
            Reading the first p symbols of w the DFA passes through p + 1 states (counting the start), so some state q occurs twice. Let x be the part read before the first visit to q,
            y the part read between the two visits, and z the rest. Then y is not empty and |xy| ≤ p.
          </p>
          <p>
            From q, reading y returns to q. So reading xyⁱz, for any i, the machine reaches q after x, stays at q through every copy of y, then reads z from q exactly as it does for w.
            It ends in the same state as on w, which accepts.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Applied to aᵖbᵖ, the loop y lies inside the a’s, so xz has fewer a’s than b’s. The machine treats xz and aᵖbᵖ alike, but only one belongs to aⁿbⁿ, so the machine is wrong on
          one of them. That is what the demo shows for your machine. A loop in the run is also a loop in the diagram, and following it more often adds a’s the machine cannot count.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Every Small Machine Loses"
          theme="teal"
          description={
            <p>
              The proofs cover every machine at once. Here the claim is checked by brute force: every DFA with up to four states over two symbols, about a million of them with four,
              tested against aⁿbⁿ or balanced brackets. The chart shows how many first fail on a word of each length; the rose bar is the best any of them does.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <EveryDfaDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The champions count as far as their states allow and then give up. For aⁿbⁿ the best three-state machine is right on every word shorter than 4, and a fourth state buys nothing:
          being right on all words up to length 4 needs five classes, those of ε, a, aa, b and ab, so five states. For balanced brackets four states reach length 6. A machine with p
          states is always wrong on some word of length at most 2p, by the pumping argument.
        </p>
        <DeepDive title="Who found these tools" accentColor="teal">
          <p>
            John Myhill’s “Finite automata and the representation of events” (Wright Air Development Center technical report, 1957) and Anil Nerode’s “Linear automaton
            transformations” (Proceedings of the American Mathematical Society, 1958) gave the characterisation by equivalence classes. It is the most complete answer to “is this
            language regular?”, since it works both ways and also gives the minimal machine.
          </p>
          <p>
            The pumping lemma for automata is usually credited to Rabin and Scott’s 1959 paper, where a repeated state shows that an automaton accepting a long word accepts
            infinitely many. Yehoshua Bar-Hillel, Micha Perles and Eli Shamir’s “On formal properties of simple phrase structure grammars” (1961) stated it again, in the form used
            today, as a special case of their pumping lemma for context-free grammars, where two pieces are pumped together: it shows that aⁿbⁿcⁿ needs more than a stack (see{' '}
            <Link href="/theory-of-computation/grammars-and-stacks" className={LINK}>
              Grammars and Stacks
            </Link>
            ). The pumping lemma is only a necessary condition: some non-regular languages can be pumped, and Myhill–Nerode is then the tool that settles them.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Prefixes that some suffix separates must lead a DFA to different states. A language is regular exactly when it has finitely many classes of such prefixes (Myhill–Nerode).</li>
          <li>The number of classes is the size of the smallest DFA, so distinguishing suffixes also prove lower bounds.</li>
          <li>The pumping lemma: a DFA with p states reading p symbols repeats a state, and the loop between can be repeated or removed without the machine noticing.</li>
          <li>aⁿbⁿ and balanced brackets are not regular. Every DFA with up to four states fails on a short word, and the champions only count as far as their states allow.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/grammars-and-stacks" className={LINK}>
            Grammars and Stacks
          </Link>{' '}
          for the machines that can count,{' '}
          <Link href="/theory-of-computation/nondeterminism" className={LINK}>
            Nondeterminism
          </Link>{' '}
          for a lower bound proved the same way, and <ModuleLink href="/proof-techniques/proof-by-contradiction">Proof Techniques: Proof by Contradiction</ModuleLink> for the shape of these
          arguments.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
