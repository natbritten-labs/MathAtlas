import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ComplexityPageLayout } from '@/components/Complexity/ComplexityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { IndependentSetReduction } from '@/components/Complexity/Reductions/IndependentSetReduction';
import { ColouringReduction } from '@/components/Complexity/Reductions/ColouringReduction';
import { SudokuToSat } from '@/components/Complexity/Reductions/SudokuToSat';

export const metadata: Metadata = {
  title: 'Reductions | Computational Complexity | MathAtlas',
  description:
    'Turn a formula into a graph and a solution into a set of vertices. 3-SAT becomes Independent Set and 3-Colouring through gadgets, and a Sudoku becomes a SAT formula — how hardness flows along reductions.',
};

export default function ReductionsPage() {
  return (
    <ComplexityPageLayout slug="reductions">
      <PageHeader title="Reductions" theme="fuchsia">
        <p>
          A reduction translates every instance of one problem into an instance of another, quickly, so that yes stays
          yes and no stays no. If the second problem could be solved fast, so could the first: hardness flows along
          reductions. In 1972 Richard Karp used them to show that 21 famous problems are all equally hard.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="From Formula to Graph"
          theme="fuchsia"
          description={
            <p>
              Flip the switches and watch one true literal per clause light up: when every clause is satisfied they form
              an independent set of size m. Then click vertices yourself and try to break the rule.
            </p>
          }
        />
        <IndependentSetReduction />
        <DeepDive title="Karp’s Reductions" accentColor="fuchsia">
          <p>
            An independent set is a set of vertices with no edge between any two of them. Given a 3-CNF formula with m
            clauses, build a triangle for each clause, one vertex per literal, and join every x to every ¬x in other
            clauses. An independent set can take at most one vertex from each triangle, so it has at most m vertices.
            If the formula is satisfiable, take one true literal from each clause: no two of them contradict, so they are
            independent. Conversely, an independent set of size m picks one literal per clause with no x and ¬x
            together, so making those literals true satisfies every clause. Satisfiable if and only if the graph has an
            independent set of size m.
          </p>
          <p>
            This is a polynomial-time many-one reduction: a fast translation of each instance, with the answer
            preserved. Richard Karp’s 1972 paper “Reducibility Among Combinatorial Problems” used chains of such
            translations, starting from satisfiability, to show 21 problems NP-complete, among them clique, vertex
            cover, chromatic number, Hamiltonian circuit and knapsack. Independent set is clique in disguise: a set is
            independent in a graph exactly when it is a clique in the complement graph. And a set is independent exactly
            when the remaining vertices form a vertex cover, a set touching every edge.
          </p>
          <p>
            Notice the size: 3m vertices and at most a quadratic number of edges, but the number of vertices grows only
            linearly with the formula. That matters for finer questions than “polynomial or not”. If a reduction blows
            n variables up into n² vertices, a 2^√N algorithm for the target would only give a 2ⁿ algorithm for the
            source. Linear-size reductions carry exponential lower bounds across intact. See also{' '}
            <ModuleLink href="/computational-complexity/the-exponential-time-hypothesis" className="text-module underline">
              The Exponential Time Hypothesis
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Colouring Gadgets"
          theme="fuchsia"
          description={
            <p>
              Toggle the variables and watch the gadgets: a clause with a true input colours cleanly, a clause with none
              pulses red. Switch to the unsatisfiable formula and press “Solve the colouring”.
            </p>
          }
        />
        <ColouringReduction />
        <DeepDive title="Gadgets That Compute" accentColor="fuchsia">
          <p>
            Three colours, three meanings. The palette triangle fixes which colour means true, which means false, and a
            third base colour B. Joining x and ¬x to each other and to B forces one of them to be T and the other F: the
            colouring has become a truth assignment. The OR gadget is the clever part. With inputs a and b, the
            triangle p₁, q₁, u can give u the colour T whenever a or b is T, but if both are F then p₁ and q₁ must take
            T and B, leaving u only F. Chain two of these to get or(or(a, b), c), and join the final output to F and B
            so it has to be T. The gadget can be coloured exactly when some input is T — the module’s tests check all
            eight input patterns.
          </p>
          <p>
            Gadgets are the working method of NP-completeness proofs: small local widgets that simulate logic inside
            another problem. Karp’s list includes chromatic number, the question of whether a graph can be coloured
            with k colours. In 1973 Larry Stockmeyer showed that 3-colouring stays NP-complete even for planar graphs,
            using a crossover gadget that lets two edges cross without interacting.
          </p>
          <p>
            Two colours are a different story. A graph is 2-colourable exactly when it is bipartite, which breadth-first
            search decides in linear time: colour a vertex, give its neighbours the other colour, and look for a clash.
            The jump from two colours to three is a jump from easy to NP-complete, just as 2-SAT is solvable in linear
            time while 3-SAT is not known to be.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Every Puzzle Is SAT"
          theme="fuchsia"
          description={
            <p>
              Click cells to set clues and watch the formula grow, then press “Solve with SAT”. Try the empty grid, and
              the puzzle whose contradiction is hidden.
            </p>
          }
        />
        <SudokuToSat />
        <DeepDive title="The Cook–Levin Theorem" accentColor="fuchsia">
          <p>
            The first two demos reduced SAT to other problems, showing they are at least as hard. This one goes the other
            way, and the direction is general. The Cook–Levin theorem, proved independently by Stephen Cook in 1971 and
            Leonid Levin in 1973, says every problem in NP reduces to SAT. A problem is in NP when a proposed answer can
            be checked in polynomial time; Cook and Levin showed how to compile any such checker, step by step, into a
            formula that is satisfiable exactly when some answer passes the check. SAT was the first problem shown
            NP-complete, and Karp’s reductions started from it.
          </p>
          <p>
            The same idea is an everyday engineering tool. Hardware verification, software package dependency
            resolution and automated planning are routinely solved by encoding them into SAT and handing the formula
            to a solver, as this demo does with a 4×4 Sudoku: 64 variables, about 400 clauses, and a solver that knows
            nothing about puzzles. The empty grid has 288 completions, all the 4×4 Sudoku grids there are.
          </p>
          <p>
            Ordinary 9×9 Sudoku is a fixed, finite puzzle, so it has no interesting asymptotic complexity. The
            generalised version on an n² × n² grid is NP-complete, shown by Takayuki Yato and Takahiro Seta in 2003.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A reduction translates instances quickly while keeping yes as yes and no as no.</li>
          <li>3-SAT becomes Independent Set with one triangle per clause and an edge between every x and ¬x.</li>
          <li>Gadgets let 3-Colouring simulate logic, so 3-Colouring is NP-complete while 2-Colouring is easy.</li>
          <li>By the Cook–Levin theorem every NP problem, Sudoku included, can be written as a SAT formula.</li>
        </ul>
      </SummaryCard>
    </ComplexityPageLayout>
  );
}
