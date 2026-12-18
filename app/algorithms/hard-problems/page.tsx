import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { BruteForceTourDemo } from '@/components/Algorithms/HardProblems/BruteForceTourDemo';
import { HeuristicsDemo } from '@/components/Algorithms/HardProblems/HeuristicsDemo';
import { RatioHistogramDemo } from '@/components/Algorithms/HardProblems/RatioHistogramDemo';

export const metadata: Metadata = {
  title: 'Hard Problems | Algorithms | MathAtlas',
  description:
    'Time a brute-force search for the shortest round trip and project how long bigger maps would take, compare fast heuristics with a proven factor-2 approximation, and measure approximation ratios over hundreds of maps solved exactly.',
};

const LINK = 'text-module hover:underline';

export default function HardProblemsPage() {
  return (
    <AlgorithmsPageLayout slug="hard-problems">
      <div className="space-y-12">
        <PageHeader title="Hard Problems">
          <p>
            Sorting, searching, shortest paths and spanning trees all have algorithms that run in polynomial time: n log n, n², n³. For some problems nobody knows such an algorithm, and most experts believe none exists. The travelling
            salesperson problem is the classic example: given cities and the distances between them, find the shortest round trip that visits each once. It is easy to state, easy to
            check a proposed answer, and, as far as anyone knows, impossible to solve quickly in general. What can still be done is the subject of this lesson.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Brute Force Meets the Factorial"
            description={
              <p>
                Choose a number of cities and let the computer measure every possible tour. It reports its speed, and what that speed means for larger maps.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <BruteForceTourDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            With n cities there are (n − 1)!/2 different tours, and the factorial outruns any speed-up of hardware: each extra city multiplies the work by about n. Dynamic programming
            does much better. The Held–Karp algorithm (Michael Held and Richard Karp, and independently Richard Bellman, 1962) records, for each set of cities and each possible last
            city, the shortest path through exactly that set: about n²·2ⁿ steps instead of n!. That is still exponential, and more than sixty years later no algorithm with a better
            worst-case bound of the form cⁿ, c &lt; 2, is known for the general problem.
          </p>
          <DeepDive title="Why “hard” has a precise meaning" accentColor="indigo">
            <p>
              The travelling salesperson problem, in its yes-or-no form (is there a tour shorter than L?), is NP-complete: a proposed tour is easy to check, and a polynomial-time
              algorithm for it would give one for every problem whose answers are easy to check, from scheduling to protein folding to breaking many codes. Stephen Cook (1971) and
              Leonid Levin (1973) showed that such complete problems exist, and Richard Karp (1972) showed that 21 familiar problems, the knapsack problem among them, are all
              complete. Whether they can be solved in polynomial time is the P versus NP question; the{' '}
              <ModuleLink href="/p-versus-np">P versus NP</ModuleLink> and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> modules tell that story.
            </p>
          </DeepDive>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Good Tours Fast"
            description={
              <p>
                For up to 150 cities, compare a greedy tour, the same tour improved by 2-opt, and a tour with a proven guarantee, built from a minimum spanning tree.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <HeuristicsDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="the double-tree tour is within a factor 2"
            statement={
              <>
                When distances obey the triangle inequality, walking around a minimum spanning tree and skipping cities already visited gives a tour at most twice as long as the
                shortest tour.
              </>
            }
          >
            <p>
              Deleting one road from the shortest tour leaves a path through every city, which is a spanning tree, so the minimum spanning tree is no longer than the best tour: T ≤
              OPT. Walking around the tree, down each branch and back, uses every tree edge twice, so the walk has length 2T. Skipping a city already visited replaces a stretch of the
              walk by a straight line, which by the triangle inequality is no longer. So the tour has length at most 2T ≤ 2·OPT.
            </p>
          </TheoremProof>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Nicos Christofides (1976), and independently Anatoliy Serdyukov, improved the factor to 3/2 by adding a cheapest matching of the tree’s odd-degree cities instead of
            doubling every edge. For more than forty years nobody beat 3/2, until Anna Karlin, Nathan Klein and Shayan Oveis Gharan proved in 2020 (published at STOC 2021) that a
            randomised variant achieves 3/2 − 10⁻³⁶: a tiny improvement, but the first. Without the triangle inequality no constant factor is possible at all unless P = NP (Sartaj
            Sahni and Teofilo Gonzalez, 1976).
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Measuring Approximation Ratios"
            description={
              <p>
                Run hundreds of random 10-city maps. Each is solved exactly and by the three heuristics, and the histogram shows how much longer the heuristic tours are.
              </p>
            }
          />
          <ClientOnly minHeight={560}>
            <RatioHistogramDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            A guarantee is a worst case, and typical maps are far kinder: 2-opt, which promises nothing, usually beats the double tree, which promises a factor of 2. Practical solvers
            combine both ideas. Local search such as the Lin–Kernighan heuristic (Shen Lin and Brian Kernighan, 1973) finds tours within a percent or two of optimal on maps of
            millions of cities, and lower bounds from linear programming prove how close they are. That is how the Concorde solver (David Applegate, Robert Bixby, Vašek Chvátal and
            William Cook) proved a tour through 85,900 points of a circuit-board layout optimal in 2006: hard in the worst case does not mean hopeless in practice.
          </p>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Trying every tour takes (n − 1)!/2 steps; dynamic programming cuts this to about n²·2ⁿ, still exponential.</li>
            <li>The travelling salesperson problem is NP-complete; a polynomial algorithm for it would settle P versus NP.</li>
            <li>Approximation algorithms give proven bounds, such as a factor of 2 from a minimum spanning tree and 3/2 from Christofides’s method.</li>
            <li>Heuristics without guarantees, like 2-opt, are often much closer to optimal in practice than the guarantees suggest.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/dynamic-programming" className={LINK}>
              Dynamic Programming
            </Link>{' '}
            for the technique behind Held–Karp,{' '}
            <Link href="/algorithms/minimum-spanning-trees" className={LINK}>
              Minimum Spanning Trees
            </Link>
            , and <ModuleLink href="/p-versus-np">P versus NP</ModuleLink>.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
