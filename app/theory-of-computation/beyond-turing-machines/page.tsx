import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { HierarchyDemo } from '@/components/TheoryOfComputation/BeyondTuring/HierarchyDemo';
import { PriorityDemo } from '@/components/TheoryOfComputation/BeyondTuring/PriorityDemo';
import { ZenoDemo } from '@/components/TheoryOfComputation/BeyondTuring/ZenoDemo';

export const metadata: Metadata = {
  title: 'Beyond Turing Machines | Theory of Computation | MathAtlas',
  description:
    'Oracle machines and Turing degrees, the arithmetical hierarchy as a classifier for famous questions, Post’s problem and the Friedberg–Muchnik priority method stage by stage, Zeno machines against the Planck time, and what quantum computers do and do not change.',
};

const LINK = 'text-module hover:underline';

export default function BeyondTuringMachinesPage() {
  return (
    <TheoryOfComputationPageLayout slug="beyond-turing-machines">
      <PageHeader title="Beyond Turing Machines" theme="teal">
        <p>
          The halting problem is undecidable, but it is not the end of the story. Give a machine the answers to the halting problem for free and ask what it still cannot do: there
          is a new halting problem, harder than the first, and above it another, without end. Between them lies a structure of surprising richness. This lesson climbs it, and then
          asks whether any physical device could climb even the first step.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Oracle Machines" theme="teal" />
        <p className="text-sm leading-relaxed text-muted-foreground">
          Alan Turing introduced oracle machines in his 1939 thesis, “Systems of logic based on ordinals” (Proceedings of the London Mathematical Society 45). An oracle machine is
          an ordinary Turing machine with one extra instruction: it may write a number n and ask whether n is in a fixed set X, the oracle, and get the answer in one step. A set A is
          <em> computable from</em> X, written A ≤<sub>T</sub> X, if some oracle machine with oracle X decides A. Sets computable from each other have the same{' '}
          <em>Turing degree</em>. The computable sets form the lowest degree, written 0, and the halting problem K has degree 0′, read “zero jump”. The same
          diagonal argument as in{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>{' '}
          works with any oracle in place.
        </p>
        <TheoremProof
          kind="Theorem"
          name="the jump"
          accent="teal"
          statement="For every set X, the halting problem for oracle machines with oracle X, written X′ = { e : machine e with oracle X halts on input e }, is not computable from X. So X′ is strictly harder than X."
        >
          <p>
            Suppose an oracle machine H with oracle X decided X′. Build the oracle machine D that, on input e, asks H whether e is in X′ (running H, oracle queries and all) and
            then does the opposite: if H says yes, D loops for ever; if H says no, D halts. D is itself an oracle machine with some index d. Run it on d. If D halts on d, then d is in
            X′, so H says yes and D loops. If D loops on d, then d is not in X′, so H says no and D halts. Both are impossible.
          </p>
          <p>
            Nothing in the argument looked inside the oracle; it only used that oracle machines can be listed and can simulate each other. That is why it relativises, and why
            the jump can be repeated: 0 &lt; 0′ &lt; 0″ &lt; 0‴ &lt; …, each degree strictly above the last.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Arithmetical Hierarchy"
          theme="teal"
          description={
            <p>
              Many famous questions say “for every number, something checkable holds” or “there is a number with a checkable property”. Count the alternations of ∃ (sky blue) and ∀
              (violet) in front, ignoring bounded quantifiers (grey), and you get the question’s level and the oracle that settles it. Where the inside can be checked, check it for
              small numbers.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <HierarchyDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="Post 1948" accent="teal">
          A set is Σₙ₊₁ exactly when it is computably enumerable with oracle 0⁽ⁿ⁾, the n-th jump; and it is Δₙ₊₁ (both Σₙ₊₁ and Πₙ₊₁) exactly when it is computable from 0⁽ⁿ⁾.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Stephen Kleene (1943) and Andrzej Mostowski (1947) set out the hierarchy; Emil Post connected it with the jumps. It explains the shape of the demo. A Π₁ statement such as
          Goldbach’s conjecture is refuted by a single counterexample, which a search would find; the halting oracle settles it by asking whether that search halts. A Π₂ statement
          such as the twin prime conjecture or the Collatz conjecture has no such finite refutation: no bounded check can refute “for every n there is a larger twin pair”. The
          consistency of ZFC is Π₁, which is why Gödel’s theorem applies to it; see <ModuleLink href="/logic/incompleteness">Logic: Incompleteness</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Post’s Problem and the Priority Method"
          theme="teal"
          description={
            <p>
              Every undecidable problem Post looked at in 1944 turned out to be exactly as hard as the halting problem. Is there a computably enumerable set strictly in between? Two
              sets A and B are built stage by stage, each requirement trying to make them differ from one procedure. Yellow rows act; orange rows are injured.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <PriorityDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="Friedberg 1957, Muchnik 1956" accent="teal">
          There are computably enumerable sets A and B with A not computable from B and B not computable from A. Neither is computable, and neither has the degree of the halting
          problem, so both lie strictly between 0 and 0′.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Emil Post asked the question in “Recursively enumerable sets of positive integers and their decision problems” (Bulletin of the AMS, 1944). Richard Friedberg, then an
          undergraduate, answered it in the Proceedings of the National Academy of Sciences in 1957, and Albert Muchnik did so independently in the Soviet Union a year earlier. Their
          tool was the priority method: an infinite list of requirements in priority order, each allowed to spoil only the requirements below it. A requirement can be injured, but
          only by the finitely many above it, each of which acts only finitely often, so each requirement is injured finitely often and is eventually met. The method became the
          workhorse of computability theory; Gerald Sacks used it in 1964 to show that between any two computably enumerable degrees there is another.
        </p>
        <DeepDive title="Why the obvious answers fail" accentColor="teal">
          <p>
            Post tried to build an intermediate set by making its complement very thin, through simple, hypersimple and hyperhypersimple sets, each defeating some way of
            reducing the halting problem to it. None of these properties is enough on its own: some sets with each property are as hard as the halting problem. Every set built from a
            natural mathematical problem that has been studied in detail, from Hilbert’s tenth problem to the word problem, has turned out to be either computable or of degree 0′.
            The intermediate sets exist, but no natural example is known.
          </p>
          <p>
            In the demo the procedures are toys with made-up running times, so the construction ends. Against every oracle program the construction never ends, but each
            requirement stops changing after finitely many stages, which is all the proof needs.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Hypercomputation"
          theme="teal"
          description={
            <p>
              Could a physical device compute 0′? The simplest proposal speeds up: step k takes 2⁻ᵏ seconds, so infinitely many steps fit in one second, and a machine that has not
              halted by then never will. Slide through the steps and watch where physics runs out.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ZenoDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Hermann Weyl described the accelerating machine in 1927, and Jack Copeland studied “accelerating Turing machines” in 2002. The trouble is in the chart: by step 144 each
          step is shorter than the Planck time, and by the Margolus–Levitin theorem (Norman Margolus and Lev Levitin, 1998) a step of length τ needs energy at least πħ/(2τ), which
          doubles at every step. A machine that settles the halting problem has to complete all the steps, not just the first few hundred.
        </p>
        <DeepDive title="Other routes past Turing" accentColor="teal">
          <p>
            <strong>Relativity.</strong> Mark Hogarth (1992) and John Earman and John Norton (1993) described spacetimes, now called Malament–Hogarth spacetimes, in which one
            observer can see the whole infinite history of another’s computation in finite time. Whether such spacetimes are physically realistic, and whether a signal could
            survive the infinite blueshift on the way, is disputed.
          </p>
          <p>
            <strong>Real numbers.</strong> A machine that stores an exact real number could store all of 0′ in its digits. Hava Siegelmann and Eduardo Sontag showed that analog
            neural networks with real-valued weights compute beyond Turing machines (Siegelmann, Science, 1995); the power comes from the weights, which no measurement can set
            to infinite precision. Lenore Blum, Michael Shub and Stephen Smale (1989) built a theory of computation over the reals for algebra, not physics.
          </p>
          <p>
            <strong>Differential equations.</strong> Marian Pour-El and Ian Richards (1981) found a wave equation in three dimensions with computable initial data whose solution at
            a later time is not computable. Their initial data are continuous but not smooth enough to be measured, and for smoother data the solution is computable again.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Quantum Computers and the Physical Thesis" theme="teal" />
        <p className="text-sm leading-relaxed text-muted-foreground">
          David Deutsch described the universal quantum computer in 1985 (Proceedings of the Royal Society A 400) and argued for a physical form of the Church–Turing thesis: every
          finitely realisable physical system can be simulated by a universal machine. Quantum computers do not compute anything a Turing machine cannot. A classical machine can
          simulate one by keeping track of every amplitude, exponentially slower but exactly, and Ethan Bernstein and Umesh Vazirani showed in 1997 that what a quantum computer
          decides efficiently can be decided by a classical one in polynomial space. What quantum computers threaten is the <em>extended</em> thesis, that every reasonable model
          can be simulated with only polynomial slowdown: Peter Shor’s factoring algorithm (1994) runs in polynomial time on a quantum computer, and no classical polynomial-time
          algorithm is known. See <ModuleLink href="/p-versus-np/quantum">P versus NP: Would a Quantum Computer Help?</ModuleLink> for that side of the question.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Robin Gandy (1980) gave a mathematical form of the thesis for machines: any discrete deterministic device built from parts that act locally, with a bound on how fast
          signals travel, computes only Turing-computable functions. The proposals above all break one of his conditions, through infinitely many steps, infinite precision or
          unbounded speed. So far, no experiment has shown nature doing any of these; see{' '}
          <Link href="/theory-of-computation/the-church-turing-thesis" className={LINK}>
            The Church–Turing Thesis
          </Link>{' '}
          for the thesis itself.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>An oracle machine may ask questions about a fixed set; the halting problem relativises, so every oracle has a strictly harder jump, and 0 &lt; 0′ &lt; 0″ &lt; ….</li>
          <li>The arithmetical hierarchy sorts statements by their quantifier alternations; by Post’s theorem, level n + 1 is what the n-th jump enumerates.</li>
          <li>Friedberg and Muchnik found computably enumerable sets strictly between computable and the halting problem, with the priority method.</li>
          <li>Proposals to compute beyond Turing machines need infinitely many steps in finite time, infinitely precise reals or exotic spacetimes; quantum computers change speed, not computability.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>
          ,{' '}
          <Link href="/theory-of-computation/reductions-and-rices-theorem" className={LINK}>
            Reductions and Rice’s Theorem
          </Link>
          ,{' '}
          <Link href="/theory-of-computation/the-busy-beaver" className={LINK}>
            The Busy Beaver
          </Link>{' '}
          for the BB(4) and BB(5) machines in the Zeno demo, <ModuleLink href="/p-versus-np/quantum">P versus NP: Would a Quantum Computer Help?</ModuleLink> and{' '}
          <ModuleLink href="/logic/incompleteness">Logic: Incompleteness</ModuleLink>.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
