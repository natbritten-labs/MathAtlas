'use client';

import { OptimizationPageLayout } from '@/components/Optimization/OptimizationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ConvexProgramDemo } from '@/components/Optimization/ConvexProgramDemo';
import { DualityGapDemo } from '@/components/Optimization/DualityGapDemo';
import { InteriorPointDemo } from '@/components/Optimization/InteriorPointDemo';

export default function ConvexOptimizationPage() {
  return (
    <OptimizationPageLayout slug="convex-optimization">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Convex Optimization</h2>
        <p className="text-foreground/80 mb-4">When a problem is convex, any valley you find is the deepest one. That single fact makes convex problems the ones we can solve reliably and fast.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Convex vs Non-Convex</h2>
        <p className="text-foreground/80 mb-4">Toggle between Convex and Non-convex mode. Count the minima: one in the convex case, several traps in the non-convex one.</p>
        <ConvexProgramDemo />
        <DeepDive title="Convex vs Non-Convex" accentColor="indigo">
          <p>A <strong>convex program</strong> minimizes a convex objective over a convex feasible set. The defining property: any local minimum is automatically global. This makes convex optimization tractable — efficient algorithms with guaranteed convergence exist. Interior point methods, in particular, solve convex programs in polynomial time.</p>
          <p>Toggle between convex and non-convex problems. In the convex case, there is a single minimum and any descent method finds it. In the non-convex case, local minima trap algorithms.</p>
          <p><strong>Key insight:</strong> Recognizing convexity is the most important step in optimization. If your problem is convex, you are guaranteed efficient solutions. If not, you face fundamentally harder challenges.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Duality Gap</h2>
        <p className="text-foreground/80 mb-4">Pick a convergence speed and press Play. The primal value falls, the dual value rises, and the gap between them shrinks to zero.</p>
        <DualityGapDemo />
        <DeepDive title="Duality Gap" accentColor="indigo">
          <p>The <strong>duality gap</strong> is the difference between primal and dual objective values. Weak duality guarantees the gap is non-negative. Strong duality, which holds for convex programs under mild conditions, says the gap closes to zero at optimality.</p>
          <p><strong>Key insight:</strong> A zero duality gap provides a certificate of optimality: you know you have found the best possible solution without needing to search further.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Interior Point Method</h2>
        <p className="text-foreground/80 mb-4">Press Auto-Play or Next Step to watch both methods race on the same polytope: simplex hops along the edges while the interior point path curves through the middle.</p>
        <InteriorPointDemo />
        <DeepDive title="Interior Point Method" accentColor="indigo">
          <p><strong>Interior point methods</strong> traverse the interior of the feasible set along a smooth central path, unlike simplex which walks along edges. A barrier function keeps iterates away from the boundary; as the barrier parameter shrinks, the path converges to the optimum.</p>
          <p><strong>Key insight:</strong> Interior point methods solve LPs and convex programs in polynomial time. They revolutionized optimization in the 1980s and are the algorithm of choice for large-scale problems.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Convex programs have no local minima traps — any local minimum is global.</li>
          <li>Strong duality provides optimality certificates via zero duality gap.</li>
          <li>Interior point methods solve convex programs in polynomial time by following the central path.</li>
        </ul>
      </section>
    </OptimizationPageLayout>
  );
}
