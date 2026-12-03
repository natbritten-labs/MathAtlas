'use client';

import { OptimizationPageLayout } from '@/components/Optimization/OptimizationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { GradientDescentDemo } from '@/components/Optimization/GradientDescentDemo';
import { LearningRateDemo } from '@/components/Optimization/LearningRateDemo';
import { MomentumAdamDemo } from '@/components/Optimization/MomentumAdamDemo';

export default function GradientDescentPage() {
  return (
    <OptimizationPageLayout slug="gradient-descent">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Gradient Descent</h2>
        <p className="text-foreground/80 mb-4">Gradient descent finds a minimum the way a hiker in fog would: feel which way is downhill, take a step, repeat. Everything depends on the size of that step.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Gradient Descent Explorer</h2>
        <p className="text-foreground/80 mb-4">Click the contour plot to drop a starting point and watch the path head downhill. Try the Bowl, Elongated, and Rosenbrock landscapes and change the learning rate.</p>
        <GradientDescentDemo />
        <DeepDive title="Gradient Descent Explorer" accentColor="indigo">
          <p><strong>Gradient descent</strong> is the workhorse of continuous optimization and machine learning. The idea is simple: move in the direction of steepest decrease (the negative gradient), taking steps proportional to a learning rate. The challenge lies in choosing the right step size and dealing with ill-conditioned landscapes.</p>
          <p>Click to place a starting point on the contour plot. Watch gradient descent trace a path toward the minimum, following the steepest direction at each step. Adjust the learning rate to see how it affects convergence.</p>
          <p><strong>Key insight:</strong> On a convex function, GD converges to the global minimum from any starting point. The Rosenbrock function shows how narrow valleys slow convergence dramatically.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Learning Rate Comparison</h2>
        <p className="text-foreground/80 mb-4">Press Play to run three learning rates from the same start. Watch the small one crawl, the large one bounce, and the middle one converge.</p>
        <LearningRateDemo />
        <DeepDive title="Learning Rate Comparison" accentColor="indigo">
          <p>The learning rate controls step size. Too small and convergence is glacially slow. Too large and the algorithm oscillates or diverges. Three simultaneous runs show the dramatic effect of this single parameter.</p>
          <p><strong>Key insight:</strong> The optimal learning rate is related to the inverse of the Lipschitz constant of the gradient. For a quadratic, it is 2/(λ<sub>max</sub> + λ<sub>min</sub>).</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Momentum and Adam</h2>
        <p className="text-foreground/80 mb-4">Press Play to race Vanilla GD, GD + Momentum, and Adam down a narrow valley. Watch which one zig-zags and which one gets there first.</p>
        <MomentumAdamDemo />
        <DeepDive title="Momentum and Adam" accentColor="indigo">
          <p><strong>Momentum</strong> adds a velocity term that accumulates past gradients, helping the optimizer barrel through narrow valleys. <strong>Adam</strong> adapts the learning rate per-parameter using running averages of gradients and squared gradients. Compare all three on a challenging landscape.</p>
          <p><strong>Key insight:</strong> Adam is the default optimizer in deep learning because it adapts to the local curvature. Momentum helps escape zig-zagging. Both outperform vanilla GD on ill-conditioned problems.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Gradient descent follows the steepest descent direction with a step proportional to the learning rate.</li>
          <li>Learning rate is critical: too small = slow, too large = divergence.</li>
          <li>Momentum and Adam accelerate convergence on ill-conditioned landscapes.</li>
        </ul>
      </section>
    </OptimizationPageLayout>
  );
}
