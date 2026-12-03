import React from 'react';
import type { Metadata } from 'next';
import { ComplexityPageLayout } from '@/components/Complexity/ComplexityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Switchboard } from '@/components/Complexity/Satisfiability/Switchboard';
import { DoublingWall } from '@/components/Complexity/Satisfiability/DoublingWall';
import { PhaseTransition } from '@/components/Complexity/Satisfiability/PhaseTransition';

export const metadata: Metadata = {
  title: 'Satisfiability | Computational Complexity | MathAtlas',
  description:
    'Flip true/false switches until every clause of a formula is satisfied. Why checking all 2ⁿ settings is a wall, and the sharp phase transition where random 3-SAT formulas go from easy to impossible.',
};

export default function SatisfiabilityPage() {
  return (
    <ComplexityPageLayout slug="satisfiability">
      <PageHeader title="Satisfiability" theme="fuchsia">
        <p>
          A formula is a list of clauses, and each clause wants at least one of its three literals to be true.
          Your job is to set the switches so that every clause is pleased at once. It sounds like a puzzle — and
          nobody knows a fast way to solve it in general.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Switchboard"
          theme="fuchsia"
          description={
            <p>
              Flip the seven switches until every clause turns green. Only two of the 128 settings work; the map
              below keeps track of where you have been.
            </p>
          }
        />
        <Switchboard />
        <DeepDive title="Formulas, Clauses and SAT" accentColor="fuchsia">
          <p>
            A <em>literal</em> is a variable or its negation, such as x₃ or ¬x₃. A <em>clause</em> is an OR of
            literals, and a formula in <em>conjunctive normal form</em> (CNF) is an AND of clauses. The
            satisfiability problem, SAT, asks whether some true/false assignment makes the whole formula true. In
            k-SAT every clause has exactly k literals. Any Boolean constraint whatsoever can be written in CNF, so
            SAT is a universal language for yes-or-no puzzles: schedules, circuits, Sudoku, hardware bugs.
          </p>
          <p>
            SAT was the first problem shown to be NP-complete — Stephen Cook proved it in 1971, and Leonid Levin
            independently in work published in 1973. A year after Cook, Richard Karp’s 1972 list of 21
            NP-complete problems included 3-SAT, reached through Cook’s reduction. NP-complete means that a fast
            algorithm for SAT would give a fast algorithm for every problem whose solutions can be checked
            quickly.
          </p>
          <p>
            The width of the clauses matters enormously. 2-SAT, where every clause has two literals, can be solved
            in linear time (Aspvall, Plass and Tarjan, 1979). With three literals per clause, the problem is
            already NP-complete.
          </p>
          <p>
            Hardness is a statement about the worst case. Industrial SAT solvers routinely handle formulas with
            millions of clauses from hardware and software verification. What nobody has is an algorithm
            guaranteed to be fast on <em>every</em> formula.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Doubling Wall"
          theme="fuchsia"
          description={
            <p>
              Press Run and watch the odometer check every setting, then drag n upwards. Each extra switch doubles
              the work, and the projected time climbs past the age of the universe.
            </p>
          }
        />
        <DoublingWall />
        <DeepDive title="Why 2ⁿ Is a Wall" accentColor="fuchsia">
          <p>
            With n variables there are 2ⁿ assignments. Checking one against m clauses takes time proportional to
            the size of the formula, so trying them all costs 2ⁿ times a polynomial — the trivial upper bound
            that every SAT algorithm is measured against. Compare the formula size, which grows only linearly in
            n.
          </p>
          <p>
            At a billion checks per second, n = 60 takes about 2⁶⁰ / 10⁹ ≈ 1.2 × 10⁹ seconds, roughly 36 years.
            n = 100 takes about 1.3 × 10²¹ seconds, or 4 × 10¹³ years — some three thousand times the age of the
            universe.
          </p>
          <p>
            Exponential time turns hardware improvements into small additive gains. A computer a thousand times
            faster lets brute force handle only about ten more variables in the same time, because 2¹⁰ ≈ 1000.
            Cleverer algorithms shrink the base of the exponential below 2, but none known removes the
            exponential — see also Searching Smarter.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Phase Transition"
          theme="fuchsia"
          description={
            <p>
              Random formulas with αn clauses: watch the share that can be satisfied fall off a cliff near 4.27
              clauses per variable. Switch between sizes to see the cliff sharpen, and hover to read the numbers.
            </p>
          }
        />
        <PhaseTransition />
        <DeepDive title="Where the Really Hard Problems Are" accentColor="fuchsia">
          <p>
            In 1991 Peter Cheeseman, Bob Kanefsky and William Taylor published “Where the really hard problems
            are”, observing that hard instances of NP-complete problems cluster at a critical value of some
            parameter. In 1992 David Mitchell, Bart Selman and Hector Levesque found the hardness peak for random
            3-SAT near 4.3 clauses per variable. Below the threshold almost all random formulas are satisfiable
            and easy; far above it almost all are unsatisfiable and refutations are found quickly; near it,
            solvers struggle most. That is an empirical observation about typical instances, not a theorem about
            the worst case.
          </p>
          <p>
            Ehud Friedgut proved in 1999 that the transition is sharp: for each n there is a threshold where the
            probability of satisfiability drops from near 1 to near 0 in a window that shrinks as n grows —
            though his theorem allows that threshold to depend on n.
          </p>
          <p>
            The value ≈ 4.267 comes from the cavity method of statistical physics (Marc Mézard, Giorgio Parisi
            and Riccardo Zecchina, 2002). For 3-SAT it is not proved: the rigorous bounds are roughly
            3.52 &lt; α₃ &lt; 4.49. In 2015 Jian Ding, Allan Sly and Nike Sun proved that the physicists’ threshold
            formula is correct for k-SAT for every sufficiently large k.
          </p>
          <p>
            At the small sizes a browser can sample, the half-satisfiable point and the hardness peak sit a little
            to the right of 4.27 — a finite-size effect that shrinks as n grows — while the effort at the peak
            climbs steeply with n.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>SAT asks whether switches can be set so that every clause of a CNF formula is true.</li>
          <li>SAT was the first NP-complete problem (Cook 1971, Levin 1973); 3-SAT is NP-complete, 2-SAT is easy.</li>
          <li>Brute force checks all 2ⁿ settings: each new variable doubles the work.</li>
          <li>Random 3-SAT flips from satisfiable to unsatisfiable near 4.27 clauses per variable, where it is hardest.</li>
        </ul>
      </SummaryCard>
    </ComplexityPageLayout>
  );
}
