import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MachineWorkbench } from '@/components/PvsNP/Machines/MachineWorkbench';
import { ModelsAndExponents } from '@/components/PvsNP/Machines/ModelsAndExponents';
import { Diagonal } from '@/components/PvsNP/Machines/Diagonal';

export const metadata: Metadata = {
  title: 'What Is a Computation? | P versus NP | MathAtlas',
  description:
    'Program a Turing machine and watch every step, measure its running time on every input, race one tape against two, and run the diagonal argument that proves more time buys strictly more power.',
};

export default function WhatIsAComputationPage() {
  return (
    <PvsNPPageLayout slug="what-is-a-computation">
      <PageHeader title="What Is a Computation?" theme="indigo">
        <p>
          To ask whether a problem is hard, you first have to say what solving it means and what counts as one step.
          In 1936 Alan Turing gave an answer simple enough to run by hand: a tape, a head that reads and writes one
          symbol at a time, and a finite table of rules. It turned out to be so robust that every computer built
          since is, for the purposes of this module, the same machine.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Machine Workbench"
          theme="indigo"
          description={
            <p>
              Press Play and watch the head zig-zag while the picture underneath records the whole run, one row per
              step. Then type another input, switch to the rule table and change a rule, and see what the chart at the
              bottom says about the slowest input of each length.
            </p>
          }
        />
        <MachineWorkbench />
        <DeepDive title="Turing’s Machine and What “Time” Means" accentColor="indigo">
          <p>
            Alan Turing introduced the machine in his 1936 paper “On Computable Numbers, with an Application to the
            Entscheidungsproblem”. It has a finite set of states, a tape of cells that is unbounded in both directions,
            and a table. At each step the machine looks at its state and the one symbol under its head; the table says
            which symbol to write there, whether to move left or right, and which state to enter. Two special states,
            accept and reject, end the run. Nothing else is allowed, and nothing else turns out to be needed.
          </p>
          <p>
            The <em>Church–Turing thesis</em> says that anything that can be computed at all, by any mechanical
            procedure, can be computed by such a machine. It is a thesis and not a theorem, because “mechanical
            procedure” is an informal idea. The evidence for it is that every precise definition of computation
            proposed since the 1930s has turned out to compute exactly the same functions.
          </p>
          <p>
            Once a step is defined, time can be counted. The <em>time complexity</em> of a machine is the function
            that sends n to the largest number of steps the machine takes on any input of length n: a worst case, as a
            function of input length. Juris Hartmanis and Richard Stearns introduced this way of measuring in 1965,
            and it is the measure in which P versus NP is stated. The palindrome machine here takes exactly
            (n + 1)(n + 2)/2 steps in the worst case, about n<sup>2</sup>/2, because it crosses the remaining input
            once for each pair of symbols it matches.
          </p>
          <p>
            The space–time picture is worth remembering. A whole computation is a grid in which each row follows from
            the row above by a rule that only looks at a few neighbouring cells. See also: The Cook–Levin Theorem,
            where that grid is turned into a logical formula.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Models and Exponents"
          theme="indigo"
          description={
            <p>
              Start the race and watch three kinds of machine check the same palindrome. Then drag the step budget and
              compare how far each one gets, and try feeding one program’s output into another at the bottom.
            </p>
          }
        />
        <ModelsAndExponents />
        <DeepDive title="Why Polynomial Time, and the Class P" accentColor="indigo">
          <p>
            The exponent depends on the machine. A second tape brings palindromes down from about n<sup>2</sup>/2 steps
            to about 3n, and the gap is real: Frederick Hennie proved in 1965 that every one-tape machine for
            palindromes needs on the order of n<sup>2</sup> steps. But the damage is limited. A two-tape machine that
            runs in time T can be simulated on one tape in about T<sup>2</sup> steps, and the other reasonable models
            of computation simulate one another with polynomial overhead as well. So whether a problem can be solved
            in polynomial time does not depend on which of them you choose.
          </p>
          <p>
            <strong>P</strong> is the class of yes-or-no problems that some machine solves in a number of steps
            bounded by a polynomial in the input length. Alan Cobham (1964) and Jack Edmonds (1965) proposed polynomial
            time as the mathematical stand-in for “feasible”. Edmonds, in “Paths, Trees, and Flowers”, called
            polynomial-time algorithms “good”. Besides being independent of the model, the class is closed under
            composition: a polynomial-time program that calls another as a subroutine, or runs on its output, is
            still polynomial, because a polynomial of a polynomial is a polynomial.
          </p>
          <p>
            It is a convention, and it has known weaknesses. An algorithm that takes n<sup>100</sup> steps is
            polynomial and useless; one that takes 1.0001<sup>n</sup> steps is exponential and would be fine for any
            input you will ever meet. In practice the convention has matched experience remarkably well: problems
            found to be in P have usually turned out to have algorithms with small exponents. That is an observation
            about the problems people have studied, not a theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Diagonal"
          theme="indigo"
          description={
            <p>
              Drag the step budget and watch the bottom row change: it always answers the opposite of the outlined
              diagonal. Then try to defeat the argument by adding that row’s own machine to the list.
            </p>
          }
        />
        <Diagonal />
        <DeepDive title="The Time Hierarchy Theorem" accentColor="indigo">
          <p>
            More time buys strictly more power. This is one of the few separations in complexity theory that has been
            proved, and the proof is Cantor’s diagonal argument run on machines. List every machine. Define D to
            accept the i-th input exactly when the i-th machine fails to accept it within the budget. Then D differs
            from every machine on the list somewhere, so no machine decides D within the budget. But D can be decided
            by a machine that simulates another machine while counting its steps on a clock, and that costs only a
            little more than the budget itself.
          </p>
          <p>
            The <em>time hierarchy theorem</em> makes “a little more” precise. Hartmanis and Stearns proved it in
            1965, and Hennie and Stearns sharpened it in 1966: if g grows a little faster than f · log f, then there
            are problems that can be decided in time g and cannot be decided in time f. One consequence is that
            exponential time strictly contains polynomial time: P ≠ EXP is a theorem. The demo is a toy version. Its
            list is finite, and its simulator is charged a flat three steps per simulated step, where the theorem’s
            logarithmic factor comes from the real cost of simulating any machine on a fixed number of tapes.
          </p>
          <p>
            Take away the clock and the same argument is Turing’s proof that the halting problem is undecidable: a
            machine that could predict whether any machine halts could be used to build one that does the opposite of
            itself.
          </p>
          <p>
            Diagonalisation separates a class from a bigger budget of the <em>same</em> resource. It has never
            separated P from NP, where the difference is not the size of the budget but whether the machine may guess.
            See also: The Barriers, which explains why this kind of argument cannot settle P versus NP unaided.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>A Turing machine is a tape, a head and a table of rules, and one application of a rule is one step.</li>
          <li>A machine’s time complexity is its worst-case number of steps as a function of the input’s length.</li>
          <li>
            Changing the model changes the exponent but not whether the time is polynomial, which is why P is defined
            by polynomial time.
          </li>
          <li>
            More time strictly increases what can be computed (the time hierarchy theorem), so P ≠ EXP is proved; P
            versus NP is not.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
