import React from 'react';
import type { Metadata } from 'next';
import { ComplexityPageLayout } from '@/components/Complexity/ComplexityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DpllTree } from '@/components/Complexity/Search/DpllTree';
import { SchoeningWalk } from '@/components/Complexity/Search/SchoeningWalk';
import { AlgorithmRace } from '@/components/Complexity/Search/AlgorithmRace';

export const metadata: Metadata = {
  title: 'Searching Smarter | Computational Complexity | MathAtlas',
  description:
    'Backtracking with unit propagation, Schöning’s random walk and PPSZ: how the best 3-SAT algorithms shrink the base of the exponential from 2ⁿ to 1.334ⁿ to 1.307ⁿ — without ever escaping it.',
};

export default function SearchingSmarterPage() {
  return (
    <ComplexityPageLayout slug="searching-smarter">
      <PageHeader title="Searching Smarter" theme="fuchsia">
        <p>
          Brute force tries all 2ⁿ assignments. Cleverer algorithms still take exponential time on 3-SAT — as far as
          anyone knows, they must — but they shrink the base: 2ⁿ, then 1.334ⁿ, then 1.307ⁿ. At n = 100 that is the
          difference between about 10³⁰ steps and under a trillion.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Backtracking with Unit Propagation"
          theme="fuchsia"
          description={
            <p>
              Step or play the search and watch dead ends get cut off early. Then switch unit propagation off and run
              the same formula again: the tree balloons.
            </p>
          }
        />
        <DpllTree />
        <DeepDive title="From Davis–Putnam to Modern SAT Solvers" accentColor="fuchsia">
          <p>
            Backtracking sets one variable at a time and retreats as soon as some clause has every literal false. The
            idea that makes it work is <em>unit propagation</em>: once every literal of a clause but one is false, the
            last one is forced, so set it at once instead of guessing. One decision often triggers a cascade of forced
            values, and a contradiction surfaces many levels earlier than plain backtracking would find it.
          </p>
          <p>
            Martin Davis and Hilary Putnam proposed a procedure for satisfiability in 1960; in 1962 Davis, George
            Logemann and Donald Loveland replaced its memory-hungry resolution step with backtracking search. The
            result, with unit propagation, is called DPLL after all four. This demo uses the plainest branching rule
            (lowest-numbered free variable, True first) so that unit propagation is the only thing that changes.
          </p>
          <p>
            Modern solvers add <em>conflict-driven clause learning</em>: when a branch fails, they work out which
            decisions were to blame, record that as a new clause, and jump back past irrelevant decisions instead of
            retreating one level at a time. The ideas appeared in GRASP (Marques-Silva and Sakallah, 1996) and were
            made fast by Chaff (2001). That is why SAT solvers often settle industrial formulas with millions of
            variables.
          </p>
          <p>
            None of this changes the worst case. Armin Haken proved in 1985 that the pigeonhole formulas — n + 1
            pigeons, n holes, every pigeon in a hole, no two sharing — need resolution proofs of exponential size. DPLL
            and clause-learning solvers are, in effect, searching for resolution proofs, so on these formulas they need
            exponential time. The three-pigeon preset above is the smallest member of that family.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Schöning’s Random Walk"
          theme="fuchsia"
          description={
            <p>
              Run the walk and watch the marker drift on the distance line: each flip of a variable from a broken
              clause moves it one step. Then run 100 trials and compare the tries they needed with (4/3)ⁿ.
            </p>
          }
        />
        <SchoeningWalk />
        <DeepDive title="Why (4/3)ⁿ" accentColor="fuchsia">
          <p>
            Uwe Schöning’s algorithm (1999) is almost embarrassingly simple: start from a random assignment; up to 3n
            times, pick an unsatisfied clause and flip one of its variables at random; if nothing has worked, start
            again. He proved that for k-SAT it finds a solution, if there is one, in expected time (2(k−1)/k)ⁿ times a
            polynomial in n — that is (4/3)ⁿ·poly(n) for 3-SAT, often quoted as 1.334ⁿ.
          </p>
          <p>
            Fix any solution and watch the Hamming distance to it. An unsatisfied clause is false, but the solution
            satisfies it, so at least one of its three variables disagrees with the solution. Flipping one of the three
            at random lowers the distance with probability at least 1/3. A walk that steps down with probability 1/3
            and up with probability 2/3 drifts away from zero, but it still reaches zero from distance j within 3n
            steps with probability about (1/2)<sup>j</sup>, up to polynomial factors. A random start is at distance j
            with probability C(n, j)/2ⁿ, and averaging (1/2)<sup>j</sup> over that gives (3/4)ⁿ. So one try succeeds
            with probability about (3/4)ⁿ, and about (4/3)ⁿ tries are enough.
          </p>
          <p>
            The argument fixes one solution only for the analysis. The walk itself never sees it, and may well finish
            at a different solution — the demo shows when that happens.
          </p>
          <p>
            The same walk, without restarts, was Christos Papadimitriou’s 1991 algorithm for 2-SAT. With two literals
            per clause the step towards a solution has probability at least 1/2, so the walk is unbiased or better, and
            it reaches a solution after O(n²) expected flips: polynomial time.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Race"
          theme="fuchsia"
          description={
            <p>
              Start the race: three algorithms solve the same random formulas at growing n, and each straight line’s
              slope is its exponential base. Click a record in the table to compare with the worst-case guarantees.
            </p>
          }
        />
        <AlgorithmRace />
        <DeepDive title="PPSZ and the Floor Under Every Bound" accentColor="fuchsia">
          <p>
            PPSZ, after Ramamohan Paturi, Pavel Pudlák, Michael Saks and Francis Zane, goes through the variables in a
            random order. For each one it asks whether a small group of clauses, together with the values already
            chosen, forces its value; if so it takes the forced value, and otherwise it guesses at random. With luck
            the forcing does most of the work and only a fraction of the variables need guessing. For 3-SAT formulas
            with a unique solution this gives 1.30704ⁿ; Timon Hertli showed in 2011 that the same bound holds for all
            3-SAT formulas. In 2019 Thomas Dueholm Hansen, Haim Kaplan, Or Zamir and Uri Zwick nudged both bounds
            lower by biasing the random choices, and later refinements have shaved off further decimals. The record
            today is still about 1.307ⁿ.
          </p>
          <p>
            The measurements and the records answer different questions. The records are guarantees for every
            formula, including ones built to be nasty; the race measures typical random formulas, which good
            algorithms find much easier. Even so, every record is of the form cⁿ with c &gt; 1: the improvements
            shrink c without ever reaching 1.
          </p>
          <p>
            Is that unavoidable? The Exponential Time Hypothesis, a later lesson in this module, conjectures that it
            is: that some c &gt; 1 is needed for 3-SAT, however clever the algorithm. It is a hypothesis, not a
            theorem.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Unit propagation sets forced values at once, pruning huge parts of the backtracking tree.</li>
          <li>Schöning’s random walk solves 3-SAT in expected (4/3)ⁿ·poly(n) time, about 1.334ⁿ.</li>
          <li>The best known worst-case bound for 3-SAT is about 1.307ⁿ, from refinements of PPSZ.</li>
          <li>Every known 3-SAT algorithm is still exponential; random formulas are far easier than the worst case.</li>
        </ul>
      </SummaryCard>
    </ComplexityPageLayout>
  );
}
