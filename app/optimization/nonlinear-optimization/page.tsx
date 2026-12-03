'use client';

import { OptimizationPageLayout } from '@/components/Optimization/OptimizationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LossLandscapeDemo } from '@/components/Optimization/LossLandscapeDemo';
import { SaddlePointDemo } from '@/components/Optimization/SaddlePointDemo';
import { SimulatedAnnealingDemo } from '@/components/Optimization/SimulatedAnnealingDemo';

export default function NonlinearOptimizationPage() {
  return (
    <OptimizationPageLayout slug="nonlinear-optimization">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Nonlinear Optimization</h2>
        <p className="text-foreground/80 mb-4">Real landscapes have many valleys, ridges, and saddles. These demos show where simple downhill search gets stuck and one way to escape.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Loss Landscape Explorer</h2>
        <p className="text-foreground/80 mb-4">Click different spots to drop gradient descent balls and watch where each one settles. Different starts often land in different minima.</p>
        <LossLandscapeDemo />
        <DeepDive title="Loss Landscape Explorer" accentColor="indigo">
          <p>Non-convex optimization is the wild west: multiple local minima, saddle points, and plateaus make finding the global optimum fundamentally difficult. Understanding the loss landscape is essential for designing algorithms that can navigate it.</p>
          <p>Click to drop gradient descent balls from different starting points. Each follows the gradient to a local minimum -- but different starts often find different minima. This is the fundamental challenge of non-convex optimization.</p>
          <p><strong>Key insight:</strong> Random restarts are a simple but effective strategy: run GD from many starting points and keep the best result. More sophisticated methods include basin-hopping and genetic algorithms.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Saddle Point Detector</h2>
        <p className="text-foreground/80 mb-4">Pick a function and watch the ball nudged off the critical point. The colored eigenvector directions show which ways curve up and which curve down.</p>
        <SaddlePointDemo />
        <DeepDive title="Saddle Point Detector" accentColor="indigo">
          <p>A <strong>saddle point</strong> is a critical point that is a minimum in some directions and a maximum in others. The Hessian&apos;s eigenvalues reveal the type: all positive = minimum, all negative = maximum, mixed = saddle.</p>
          <p><strong>Key insight:</strong> In high-dimensional optimization (like deep learning), saddle points are far more common than local minima. Algorithms that can escape saddle points are essential.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Simulated Annealing</h2>
        <p className="text-foreground/80 mb-4">Press Start to run simulated annealing alongside plain gradient descent, or set the temperature yourself. Gradient descent gets stuck while annealing often finds the deepest valley.</p>
        <SimulatedAnnealingDemo />
        <DeepDive title="Simulated Annealing" accentColor="indigo">
          <p><strong>Simulated annealing</strong> escapes local minima by occasionally accepting uphill moves. The probability of accepting a worse solution decreases with &quot;temperature,&quot; which cools over time. Early on, the algorithm explores freely; later, it settles into the best basin found.</p>
          <p><strong>Key insight:</strong> SA is inspired by metallurgical annealing. With a sufficiently slow cooling schedule, SA is guaranteed to find the global optimum -- but &quot;sufficiently slow&quot; can mean exponentially slow.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Non-convex landscapes have multiple local minima; different starting points lead to different solutions.</li>
          <li>Saddle points (mixed Hessian eigenvalues) are more common than local minima in high dimensions.</li>
          <li>Simulated annealing escapes local traps by accepting uphill moves with decreasing probability.</li>
        </ul>
      </section>
    </OptimizationPageLayout>
  );
}
