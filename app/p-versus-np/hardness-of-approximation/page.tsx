import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GoodEnough } from '@/components/PvsNP/Approximation/GoodEnough';
import { TheThresholds } from '@/components/PvsNP/Approximation/TheThresholds';
import { ThreeQueries } from '@/components/PvsNP/Approximation/ThreeQueries';
import { VERIFIED_ON } from '@/lib/pnp/state-of-play';

export const metadata: Metadata = {
  title: 'Hardness of Approximation | P versus NP | MathAtlas',
  description:
    'Race approximation algorithms against the true optimum, see where the best known algorithm stops and proven hardness begins for nine problems, and run the three-query linearity test at the root of the PCP theorem.',
};

export default function HardnessOfApproximationPage() {
  return (
    <PvsNPPageLayout slug="hardness-of-approximation">
      <PageHeader title="Hardness of Approximation" theme="indigo">
        <p>
          If finding the best answer is NP-hard, settle for a good one. For some problems a polynomial-time algorithm
          can get within one percent of the optimum. For others it provably cannot get within a factor of a million,
          unless P = NP. The line between the two is drawn by one of the deepest theorems in computer science.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Good Enough"
          theme="indigo"
          description={
            <p>
              Pick a problem and compare a fast algorithm’s answer with the true optimum. Drag the cities, press Play
              to watch the tour being built, and try “Worst case” on each tab to push the algorithm towards its bound.
            </p>
          }
        />
        <GoodEnough />
        <DeepDive title="Approximation Algorithms and Their Guarantees" accentColor="indigo">
          <p>
            An <strong>α-approximation algorithm</strong> runs in polynomial time and, on every input, returns a
            solution within a factor α of the optimum. The difficulty is that the algorithm cannot compute the optimum
            it is being compared with. Every proof therefore rests on a <em>lower bound for the optimum that the
            algorithm can see</em>. For the travelling salesman it is the minimum spanning tree: delete one leg of the
            best tour and a spanning tree remains, so the tree is shorter. Walking round the tree costs twice the tree,
            and short-cuts never lengthen a walk when distances obey the triangle inequality, which gives a factor 2.
          </p>
          <p>
            Nicos Christofides (1976), and independently Anatoliy Serdyukov, replaced the doubling by a minimum-weight
            perfect matching on the tree’s odd-degree vertices. The best tour, short-cut to those vertices, splits into
            two matchings, so the cheaper one costs at most half the optimum, and the total is at most 3/2. For vertex
            cover the visible lower bound is a matching: no vertex can cover two of its edges, so taking both ends of a
            maximal matching is within a factor 2.
          </p>
          <p>
            For MAX-3SAT a clause on three different variables fails a uniformly random assignment with probability
            1/8, so the expected number of satisfied clauses is 7/8 of all of them, and the optimum is at most all of
            them. David Johnson (1974) removed the coins by the method of conditional expectations: fix one variable at
            a time, always to the value that keeps the expected count from falling. For set cover the greedy algorithm
            is within a factor H(k) = 1 + 1/2 + … + 1/k, about ln k, where k is the size of the largest set; here the
            ratio is not a constant, and the worst-case tab shows it growing.
          </p>
          <p>
            The demos compare each algorithm with an optimum found by exponential search on a dozen or so items. That
            checks the guarantees on small cases; the guarantees themselves are theorems, true at every size. See also:
            The Web of Reductions, where these problems are shown to be one problem in disguise as far as exact
            solution goes. As the next demo shows, approximation tells them apart.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Thresholds"
          theme="indigo"
          description={
            <p>
              Tap a bar to see who proved what. Then slide ε to buy accuracy with time on a knapsack, and switch to
              arbitrary distances to see a claimed ratio turn into a test for Hamiltonian cycles.
            </p>
          }
        />
        <TheThresholds />
        <DeepDive title="Classes of Approximability and Unique Games" accentColor="indigo">
          <p>
            NP-complete problems are all equally hard to solve exactly, in the sense that each reduces to every other.
            Those reductions do not preserve how good an approximate answer is, and the optimisation versions fall
            into very different classes. Some have an <strong>approximation scheme</strong>: for every ε &gt; 0 a
            polynomial-time algorithm within a factor 1 + ε. Knapsack has a fully polynomial one, with time polynomial
            in 1/ε as well (Oscar Ibarra and Chul Kim, 1975); points in the plane have a scheme for the travelling
            salesman (Sanjeev Arora, 1996, and independently Joseph Mitchell). Some problems have a constant factor and
            provably nothing better than some other constant. Set cover has a logarithmic factor and no constant.
            Clique has essentially nothing.
          </p>
          <p>
            A hardness threshold is a theorem of the form “achieving ratio r in polynomial time would imply P = NP”.
            The oldest is the one run in the demo: Sartaj Sahni and Teofilo Gonzalez (1976) observed that for the
            travelling salesman with arbitrary distances any constant ratio at all would decide Hamiltonian cycle.
            Thresholds for problems such as MAX-3SAT, vertex cover and clique were out of reach until the PCP theorem
            of the next demo. With it, Johan Håstad proved in 2001 that beating 7/8 for MAX-3SAT by any constant is
            NP-hard, so the coin-flipping algorithm is the best possible unless P = NP.
          </p>
          <p>
            Several bars still have a gap in the refereed literature. The <strong>Unique Games Conjecture</strong>,
            proposed by Subhash Khot in 2002, asserts that a particular constraint-satisfaction problem is NP-hard to
            approximate. Researchers were divided about it, but knew that it would close many gaps exactly: factor 2
            would be optimal for vertex cover (Khot and Oded Regev, 2008), and the Goemans–Williamson constant 0.878…
            optimal for Max Cut (Khot, Guy Kindler, Elchanan Mossel and Ryan O’Donnell).
          </p>
          <p>
            In October 2026 OpenAI released a proof of the conjecture written by one of its models, with direct proofs
            of both consequences. The Lean formalisation covers all three statements. MathVet, an independent
            reviewer, re-ran it and compared the formal statements with the claims, a reading done by AI agents and not an expert review. Ariel Elboim wrote an 11-page version of the argument. As of{' '}
            {VERIFIED_ON} it has not been refereed, so the demo still marks these results separately from the older
            theorems. Like all hardness results here, they assume P ≠ NP.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three Queries"
          theme="indigo"
          description={
            <p>
              The grid is a proof, and the verifier reads only three of its cells: flip some cells, run the test, and
              watch the chance of being caught track how wrong the table is. Then slide an approximation ratio into the
              gap below.
            </p>
          }
        />
        <ThreeQueries />
        <DeepDive title="The PCP Theorem" accentColor="indigo">
          <p>
            The <strong>PCP theorem</strong> says that every proof of an NP statement can be rewritten in a form that a
            randomised verifier checks by reading only a constant number of its bits: a correct proof is always
            accepted, and for a false statement every purported proof is rejected with constant probability. In
            symbols, NP = PCP(log n, O(1)): logarithmically many random bits, constantly many queries. It was proved
            in 1992 by Sanjeev Arora and Shmuel Safra and by Arora, Carsten Lund, Rajeev Motwani, Madhu Sudan and Mario
            Szegedy, building on the theory of interactive proofs. Irit Dinur gave a combinatorial proof by gap
            amplification in 2006. See also: Proofs as Conversations.
          </p>
          <p>
            The demo runs one ingredient only, and is not a PCP. The <strong>linearity test</strong> of Manuel Blum,
            Michael Luby and Ronitt Rubinfeld (1990) reads f(x), f(y) and f(x ⊕ y) for random x and y. If f is at
            distance δ from the nearest linear function, the test rejects with probability at least δ. Writing f̂(S)
            for the correlation of f with the linear function of the subset S, the rejection probability is exactly ½
            − ½ Σ f̂(S)<sup>3</sup>, and the bound follows because the squares of the f̂(S) add up to 1. In the
            algebraic proof of the theorem the prover writes the witness in an error-correcting code built from linear
            functions, so that any lie is smeared across many positions, and tests like this one are how the verifier
            confirms that the table it is reading is a codeword at all.
          </p>
          <p>
            The link to approximation was found by Uriel Feige, Shafi Goldwasser, László Lovász, Shmuel Safra and Mario
            Szegedy in 1991, for Clique. In the form used here: the verifier’s possible checks, one for each outcome of
            its coins, are constraints on the bits of the proof. For a true statement some proof satisfies all of them;
            for a false one every proof violates a constant fraction. So the PCP theorem is equivalent to a statement
            about approximation: there is a constant ρ &lt; 1 such that telling satisfiable 3-CNF formulas from those
            in which at most a ρ fraction of the clauses can be satisfied is NP-hard. An approximation algorithm with
            ratio better than ρ would tell them apart.
          </p>
          <p>
            All of these hardness results are conditional on P ≠ NP, which is unproved. What is proved is the
            implication: an algorithm beating the threshold would give P = NP.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>
            An approximation algorithm is proved good by comparing it with a lower bound it can see, such as a spanning
            tree or a matching, never with the optimum itself.
          </li>
          <li>
            Problems that are equally hard to solve exactly differ enormously in approximation: knapsack to any
            accuracy, vertex cover within 2, set cover within ln n, clique hardly at all.
          </li>
          <li>
            Three random queries catch a table that is far from linear with probability at least its distance, and
            repeating the test drives the error down geometrically.
          </li>
          <li>
            The PCP theorem (1992) turns proof checking into a gap, and with it thresholds such as Håstad’s 7/8 for
            MAX-3SAT are known exactly, assuming P ≠ NP.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
