'use client';

import { OptimizationPageLayout } from '@/components/Optimization/OptimizationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LagrangeMultipliers2DDemo } from '@/components/Optimization/LagrangeMultipliers2DDemo';
import { LagrangeMultipliers3DDemo } from '@/components/Optimization/LagrangeMultipliers3DDemo';
import { KKTConditionsDemo } from '@/components/Optimization/KKTConditionsDemo';

export default function ConstrainedOptimizationPage() {
  return (
    <OptimizationPageLayout slug="constrained-optimization">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Constrained Optimization</h2>
        <p className="text-foreground/80 mb-4">Finding the best point is harder when you are only allowed to stand on a curve or inside a fence. The trick is to watch where the level curves just touch the constraint.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Lagrange Multipliers (2D)</h2>
        <p className="text-foreground/80 mb-4">Pick a problem and slide the point along the constraint, or press Auto-play. At the optimum the level curve just touches the constraint and the two gradient arrows line up.</p>
        <LagrangeMultipliers2DDemo />
        <DeepDive title="Lagrange Multipliers (2D)" accentColor="indigo">
          <p>In constrained optimization, we seek the best value of an objective function subject to constraints. <strong>Lagrange multipliers</strong> handle equality constraints by finding points where the objective&apos;s gradient is parallel to the constraint&apos;s gradient. The <strong>KKT conditions</strong> generalize this to inequality constraints.</p>
          <p>At the constrained optimum, the level curve of the objective is tangent to the constraint curve. This means &nabla;f = &lambda;&nabla;g: the gradients are parallel. Slide along the constraint to find where this happens.</p>
          <p><strong>Key insight:</strong> The Lagrange multiplier &lambda; measures the rate of change of the optimal value with respect to the constraint. It is the &quot;shadow price&quot; of relaxing the constraint.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Lagrange Multipliers (3D View)</h2>
        <p className="text-foreground/80 mb-4">Change the angle to move a point around the constraint curve and watch the objective rise and fall above it. The constrained optimum is the peak or trough of that profile.</p>
        <LagrangeMultipliers3DDemo />
        <DeepDive title="Lagrange Multipliers (3D View)" accentColor="indigo">
          <p>Visualize the objective function restricted to the constraint. As a point travels along the constraint curve, the objective value rises and falls. The constrained optimum is the peak (or trough) of this restricted function.</p>
          <p><strong>Key insight:</strong> The method of Lagrange multipliers converts a constrained problem into an unconstrained one by introducing auxiliary variables, one for each constraint.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">KKT Conditions</h2>
        <p className="text-foreground/80 mb-4">Hover over each constraint to see whether it is active at the optimum and what its multiplier &lambda; is. Inactive constraints always get &lambda; = 0.</p>
        <KKTConditionsDemo />
        <DeepDive title="KKT Conditions" accentColor="indigo">
          <p>The <strong>Karush-Kuhn-Tucker conditions</strong> extend Lagrange multipliers to inequality constraints. At the optimum, each constraint is either active (binding) or inactive, and complementary slackness says &lambda;&middot;g = 0 for each constraint.</p>
          <p><strong>Key insight:</strong> KKT conditions are necessary for optimality under constraint qualifications and sufficient in convex problems. They are the foundation of all constrained optimization algorithms.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>At a constrained optimum, &nabla;f is parallel to &nabla;g (Lagrange condition).</li>
          <li>The multiplier &lambda; is the shadow price of the constraint.</li>
          <li>KKT conditions handle inequalities via complementary slackness: &lambda;&middot;g = 0.</li>
        </ul>
      </section>
    </OptimizationPageLayout>
  );
}
