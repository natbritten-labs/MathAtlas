import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { FiveModelsDemo } from '@/components/TheoryOfComputation/ChurchTuring/FiveModelsDemo';
import { TwoCounterDemo } from '@/components/TheoryOfComputation/ChurchTuring/TwoCounterDemo';
import { MuRecursionDemo } from '@/components/TheoryOfComputation/ChurchTuring/MuRecursionDemo';

export const metadata: Metadata = {
  title: 'The Church–Turing Thesis | Theory of Computation | MathAtlas',
  description:
    'One function computed live by a Turing machine, a register machine, Minsky’s two-counter machine, μ-recursive equations and a λ-term, all agreeing. Why every reasonable model computes the same functions, and why the thesis is a claim about the world rather than a theorem.',
};

const LINK = 'text-module hover:underline';

export default function ChurchTuringThesisPage() {
  return (
    <TheoryOfComputationPageLayout slug="the-church-turing-thesis">
      <PageHeader title="The Church–Turing Thesis" theme="teal">
        <p>
          Within a few years in the 1930s, several people defined “computable” in completely different ways. Kurt Gödel and Jacques Herbrand used equations that define functions
          by recursion; Alonzo Church used the λ-calculus, a notation for functions applied to functions; Alan Turing and Emil Post used machines and marks on a tape. Every one of
          these definitions turned out to describe exactly the same functions. So did every model proposed since, from register machines to cellular automata. The Church–Turing
          thesis says this is no accident: the computable functions are exactly the functions a Turing machine can compute.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Five Machines, One Function"
          theme="teal"
          description={
            <p>
              Choose addition or multiplication and two numbers. Five models compute the answer, each for real: a Turing machine on a tape of 1s, a register machine, Minsky’s
              two-counter machine, a pair of μ-recursive equations and a λ-term. Answers in green agree; the bars compare step counts on a log scale.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <FiveModelsDemo />
        </ClientOnly>
        <Theorem name="Kleene 1936; Turing 1937; Shepherdson and Sturgis 1963" accent="teal">
          A function from natural numbers to natural numbers is computable by a Turing machine if and only if it is μ-recursive, if and only if it is λ-definable, if and only if
          it is computable by a register machine.
        </Theorem>
        <Proof accent="teal">
          <p>
            Each model simulates the next, round a cycle. <em>μ-recursive ⇒ register machine:</em> zero, successor and projections are one instruction each; composition runs the
            inner programs one after another on fresh registers; primitive recursion is a loop that counts down the last argument; μ is a loop that tries y = 0, 1, 2, … until the
            inner program returns 0.
          </p>
          <p>
            <em>Register machine ⇒ Turing machine:</em> write the registers on the tape in unary, separated by markers. Incrementing a register shifts everything to its right one
            square; decrementing and testing for zero are similar. Each instruction becomes a block of states.
          </p>
          <p>
            <em>Turing machine ⇒ μ-recursive:</em> code a configuration (state, head position, tape contents) as a single number. The function taking one configuration’s code to
            the next one’s is primitive recursive, and so is the function giving the configuration after t steps. The machine’s output is then a primitive recursive function of
            the least t at which the configuration is halting, and finding that t is one use of μ. This is Kleene’s normal form theorem: one μ suffices. Church’s λ-definability
            joins the cycle by Kleene’s 1936 proof that it coincides with general recursiveness, and Turing’s 1937 proof that it coincides with computability by his machines.
          </p>
        </Proof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Two Counters Are Enough"
          theme="teal"
          description={
            <p>
              Marvin Minsky showed in 1961 that a machine with only two counters, each able to add one, subtract one and test for zero, can do whatever a register machine can. The
              trick packs every register into one number. Run it and watch x (violet) decode into the registers (sky blue) as it goes.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <TwoCounterDemo />
        </ClientOnly>
        <Formula>
          x = 2<sup>r₁</sup> · 3<sup>r₂</sup> · 5<sup>r₃</sup> ⋯ &nbsp;&nbsp; INC rᵢ: x ↦ pᵢ·x &nbsp;&nbsp; DEC rᵢ: x ↦ x / pᵢ if pᵢ divides x
        </Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          By unique factorisation, x determines every register. Multiplying by 3 means: empty x into y, adding three to y for each one taken from x, then empty y back into x.
          Dividing by 3 empties x into y in groups of three, keeping the remainder in the control state: a remainder of 0 means the register was non-zero. The answer is right, and
          exponentially slow: each original step costs a pass over x, which is exponential in the register values. Joachim Lambek (1961) and John Shepherdson and Howard Sturgis
          (1963) introduced register machines with any number of registers as a cleaner model than the Turing machine; Minsky’s two-counter result, in his 1961 paper on Post’s tag
          problem and his 1967 book <em>Computation: Finite and Infinite Machines</em>, shows how little is needed.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Functions from Equations"
          theme="teal"
          description={
            <p>
              Write functions as equations, built from zero, successor, projections, composition, primitive recursion and the search operator μ. The page compiles each to its
              formal term and evaluates it. Try isqrt, the integer square root found by μ, and never, a μ that searches for ever.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <MuRecursionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Without μ, every definition is a nest of bounded loops, so every function halts on every input: these are the primitive recursive functions, which Gödel used in his 1931
          incompleteness paper. They are not all the computable functions. Wilhelm Ackermann gave a computable function in 1928 that grows faster than any primitive recursive one,
          and a diagonal argument shows that no total, computable listing of total functions can be complete. Adding μ, the unbounded search, gives Kleene’s μ-recursive functions
          (1936), and with them partial functions such as never, undefined everywhere. Partiality is the price of completeness: see{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>
          .
        </p>
        <DeepDive title="A thesis, not a theorem" accentColor="teal">
          <p>
            The theorem above relates precise definitions to each other. The thesis relates a precise definition to an informal idea, “computable by a mechanical procedure”, so it
            cannot be proved the same way. Church stated it in 1936 (“An unsolvable problem of elementary number theory”, for λ-definability and recursiveness); Turing gave his
            argument from the limits of a human computer the same year, and added an appendix sketching that his computability coincides with Church’s λ-definability, which he
            proved in full in 1937. Stephen Kleene called it “Thesis I” in 1943 and “Church’s thesis” in his 1952 book <em>Introduction to Metamathematics</em>.
          </p>
          <p>
            The evidence is of three kinds: every model anyone has proposed has turned out to be equivalent; the class of functions is closed under every natural construction;
            and Turing’s analysis of what a person following rules can do. A counterexample would be a procedure everyone agreed was mechanical, computing a function no Turing
            machine can. None is known.
          </p>
          <p>
            Robin Gandy (1980, “Church’s thesis and principles for mechanisms”) asked the same question of machines rather than people, and showed that any discrete
            deterministic device obeying a few physical principles, a finite speed of signals and bounded density of information among them, computes only Turing-computable
            functions. The stronger claim that every physical process can be simulated by a Turing machine, the physical Church–Turing thesis, is an empirical claim about the
            universe; see{' '}
            <Link href="/theory-of-computation/beyond-turing-machines" className={LINK}>
              Beyond Turing Machines
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Turing machines, register machines, two-counter machines, μ-recursive functions and the λ-calculus compute exactly the same functions; each simulates the others.</li>
          <li>The models differ enormously in speed. Minsky’s two-counter machine is exponentially slower than a register machine, and still gets every answer right.</li>
          <li>Primitive recursion alone gives only functions that always halt, and misses some computable ones; the unbounded search μ completes the class and brings partial functions.</li>
          <li>The Church–Turing thesis identifies the informal idea of an algorithm with these definitions. It is a claim about the world, supported by evidence, not a theorem.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/lambda-calculus" className={LINK}>
            The Lambda Calculus
          </Link>{' '}
          for Church’s model, <Link href="/theory-of-computation/turing-machines" className={LINK}>Turing Machines</Link>,{' '}
          <ModuleLink href="/collatz-conjecture/fractran-and-undecidability">Collatz Conjecture: FRACTRAN and Undecidability</ModuleLink> for Conway’s prime-exponent machine, a
          cousin of Minsky’s, and <ModuleLink href="/logic/incompleteness">Logic: Gödel &amp; Incompleteness</ModuleLink> for where recursive functions began.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
