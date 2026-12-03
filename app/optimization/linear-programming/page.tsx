'use client';

import { OptimizationPageLayout } from '@/components/Optimization/OptimizationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FeasibleRegionDemo } from '@/components/Optimization/FeasibleRegionDemo';
import { SimplexMethodDemo } from '@/components/Optimization/SimplexMethodDemo';
import { LPDualityDemo } from '@/components/Optimization/LPDualityDemo';

export default function LinearProgrammingPage() {
  return (
    <OptimizationPageLayout slug="linear-programming">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Linear Programming</h2>
        <p className="text-foreground/80 mb-4">A linear program looks for the best corner of a many-sided shape. Rotate, pivot, and pair problems up to see why the answer always sits at a vertex.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Feasible Region Builder</h2>
        <p className="text-foreground/80 mb-4">Pick a set of constraints and rotate the objective direction. Watch the optimal point jump from vertex to vertex, never stopping in the middle.</p>
        <FeasibleRegionDemo />
        <DeepDive title="Feasible Region Builder" accentColor="indigo">
          <p>A <strong>linear program</strong> optimizes a linear objective function subject to linear inequality constraints. The feasible set is a convex polytope, and the optimum always occurs at a vertex. The simplex method exploits this by walking along edges of the polytope, improving the objective at each step.</p>
          <p>Linear constraints define half-planes. Their intersection is the feasible polytope. Rotate the objective direction to see the optimum slide between vertices.</p>
          <p><strong>Key insight:</strong> The fundamental theorem of LP: if a finite optimum exists, it is attained at a vertex of the feasible polytope.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Simplex Method</h2>
        <p className="text-foreground/80 mb-4">Choose an objective and press Next Pivot or Auto-Play. Each pivot moves to a neighboring vertex with a better value until no neighbor improves.</p>
        <SimplexMethodDemo />
        <DeepDive title="Simplex Method" accentColor="indigo">
          <p>The <strong>simplex method</strong> starts at a vertex and pivots to adjacent vertices along edges, always improving the objective. Watch it trace a path along the polytope boundary to the optimum.</p>
          <p><strong>Key insight:</strong> Despite worst-case exponential time, the simplex method is remarkably efficient in practice. It typically finds the optimum in O(m) pivots for m constraints.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">LP Duality</h2>
        <p className="text-foreground/80 mb-4">Switch between the examples and compare the primal minimum with the dual maximum. They always match.</p>
        <LPDualityDemo />
        <DeepDive title="LP Duality" accentColor="indigo">
          <p>Every LP has a <strong>dual</strong> problem. The primal minimizes, the dual maximizes. <strong>Strong duality</strong> says their optimal values are equal. Complementary slackness links the solutions.</p>
          <p><strong>Key insight:</strong> Duality provides a certificate of optimality: if you find primal and dual solutions with equal objectives, both must be optimal.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>LP optima occur at vertices of the feasible polytope.</li>
          <li>The simplex method walks along edges, improving at each pivot.</li>
          <li>Strong duality: primal optimal = dual optimal, providing a certificate of optimality.</li>
        </ul>
      </section>
    </OptimizationPageLayout>
  );
}
