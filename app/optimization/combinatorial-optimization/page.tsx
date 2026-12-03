'use client';

import { OptimizationPageLayout } from '@/components/Optimization/OptimizationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BranchAndBoundDemo } from '@/components/Optimization/BranchAndBoundDemo';
import { TSPDemo } from '@/components/Optimization/TSPDemo';
import { KnapsackDemo } from '@/components/Optimization/KnapsackDemo';

export default function CombinatorialOptimizationPage() {
  return (
    <OptimizationPageLayout slug="combinatorial-optimization">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Integer and Combinatorial Optimization</h2>
        <p className="text-foreground/80 mb-4">Some choices are all or nothing: a city is on the route or it isn&apos;t, an item goes in the bag or it doesn&apos;t. These demos search such choices for the best one.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Branch and Bound</h2>
        <p className="text-foreground/80 mb-4">Press Next Step to grow the search tree one sub-problem at a time. Watch the LP bound at each node decide which branches get pruned.</p>
        <BranchAndBoundDemo />
        <DeepDive title="Branch and Bound" accentColor="indigo">
          <p>When variables must be integers, optimization becomes fundamentally harder. Rounding the continuous solution often gives a poor answer. <strong>Branch and bound</strong> systematically searches the integer solution space using LP relaxations as bounds. Classic problems like the <strong>traveling salesman</strong> and <strong>knapsack</strong> showcase both exact and heuristic approaches.</p>
          <p>Branch and bound solves integer LPs by exploring a tree of sub-problems. Each node solves an LP relaxation. Branches where the bound is worse than the best known integer solution are pruned.</p>
          <p><strong>Key insight:</strong> The LP relaxation bound guides the search. Tighter bounds mean more pruning and faster solutions. This is why LP solving speed matters even for integer problems.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Traveling Salesman Problem</h2>
        <p className="text-foreground/80 mb-4">Press Compare Tours to race nearest-neighbor and 2-opt against the brute-force optimal tour. Shuffle Cities and see how close the heuristics get.</p>
        <TSPDemo />
        <DeepDive title="Traveling Salesman Problem" accentColor="indigo">
          <p>Find the shortest tour visiting every city exactly once. The TSP is NP-hard, but heuristics like nearest-neighbor and 2-opt local search find good solutions fast. Compare with the brute-force optimal on a small instance.</p>
          <p><strong>Key insight:</strong> 2-opt improves tours by swapping edge pairs. It typically gets within 5-10% of optimal on random instances. The gap between heuristic and optimal shrinks for structured problems.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Knapsack Problem</h2>
        <p className="text-foreground/80 mb-4">Set the capacity and press Fill Table to watch dynamic programming build up the best value cell by cell. Then compare its pick with the greedy choice.</p>
        <KnapsackDemo />
        <DeepDive title="Knapsack Problem" accentColor="indigo">
          <p>Select items with given weights and values to maximize total value without exceeding capacity. Dynamic programming solves this exactly, but the greedy heuristic (best value-to-weight ratio first) sometimes fails.</p>
          <p><strong>Key insight:</strong> The DP table reveals the optimal substructure: the best solution for capacity w using items 1..i builds on solutions for smaller sub-problems. This is the essence of dynamic programming.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Integer optimization is NP-hard in general; branch and bound uses LP relaxations to prune the search.</li>
          <li>Heuristics like 2-opt and nearest-neighbor give good approximate solutions quickly.</li>
          <li>Dynamic programming solves knapsack and similar problems with optimal substructure exactly.</li>
        </ul>
      </section>
    </OptimizationPageLayout>
  );
}
