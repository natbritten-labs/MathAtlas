import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LossSurfaceExplorer } from '@/components/MachineLearning/LossLandscapes/LossSurfaceExplorer';
import { OptimizerComparison } from '@/components/MachineLearning/LossLandscapes/OptimizerComparison';
import { SaddlePointExplorer } from '@/components/MachineLearning/LossLandscapes/SaddlePointExplorer';
import { SGDNoise } from '@/components/MachineLearning/LossLandscapes/SGDNoise';

export const metadata: Metadata = {
  title: 'Loss Landscapes & Gradient Descent | Machine Learning | MathAtlas',
  description:
    'A loss function is a surface — training is rolling down it. Compare gradient descent, momentum, and Newton on real loss landscapes.',
};

export default function LossLandscapesPage() {
  return (
    <MachineLearningPageLayout slug="loss-landscapes">
      <PageHeader title="Loss Landscapes & Gradient Descent" theme="emerald">
        <p>
          Training a model means rolling a ball downhill on a loss surface. Try different
          surfaces and different rolling rules, and see where each one gets stuck.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Loss Surface Explorer"
          description="Pick a surface, click to set a starting point, and run gradient descent. The bowl, Rosenbrock, saddle, and Himmelblau surfaces each trip it up in a different way."
          theme="emerald"
        />
        <LossSurfaceExplorer />
        <DeepDive title="Rolling downhill" accentColor="emerald">
          <p>
            Training a machine learning model means choosing parameters that make some loss
            function L as small as possible. If your model has two parameters, the loss is a
            surface over the plane — a landscape, with hills, valleys, ridges, and saddles.
            Training is the act of rolling a ball down that surface. The math is the geometry
            of the surface; the algorithm is the rolling rule.
          </p>
          <p>
            The most basic rule is <strong>gradient descent</strong>: at each step, take the
            direction of steepest descent — the negative gradient of L — and move a small
            distance in that direction. The gradient is the local first derivative; it tells
            you only what is happening immediately around your current point. Curvature, the
            second derivative, is encoded in the Hessian. Different optimizers use different
            amounts of this geometric information, and that choice determines whether you
            smoothly reach the minimum, oscillate, escape a saddle, or diverge.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Loss function:</strong> a smooth scalar function L(θ) of the parameters θ.
              In practice θ is high-dimensional; we visualize 2D slices to build intuition that
              transfers.
            </li>
            <li>
              <strong>Gradient ∇L:</strong> a vector field on parameter space pointing in the
              direction of steepest increase. The negative gradient is the steepest-descent
              direction.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Optimizer Race — GD vs Momentum vs Newton"
          description="Race gradient descent, momentum, and Newton&apos;s method from the same start. Momentum adds velocity; Newton uses the full Hessian."
          theme="emerald"
        />
        <OptimizerComparison />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Newton step:</strong> x ← x − H⁻¹ ∇L. When the Hessian is positive
              definite, Newton&apos;s method converges quadratically — but each step costs a
              matrix inversion, which is why we settle for first-order methods at scale.
            </li>
            <li>
              <strong>Momentum:</strong> a moving average of past gradients. It dampens
              oscillation across the steep directions of a long valley and speeds up motion
              along the gentle direction. Geometrically, it&apos;s a discretization of a
              second-order ODE — the trajectory of a damped massive ball.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Saddle Points & the Hessian"
          description="Click to place the ball and read the Hessian&apos;s eigenvalues: both positive is a minimum, both negative a maximum, mixed signs a saddle. Start exactly on the saddle, then just off it."
          theme="emerald"
        />
        <SaddlePointExplorer />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Hessian H:</strong> the matrix of second partial derivatives. Its
              eigenvalues are the principal curvatures, and their signs classify minima,
              maxima, and saddles.
            </li>
            <li>Saddle points are where gradient descent slows — the escape direction is the negative-eigenvalue eigenvector of the Hessian.</li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="SGD Noise on a Multi-Modal Landscape"
          description="Run noisy SGD and clean batch GD on the same bumpy landscape. Turn up the noise and watch SGD hop a ridge into a deeper basin that GD never finds."
          theme="emerald"
        />
        <SGDNoise />
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>A loss function is a surface; training is descent.</li>
          <li>The gradient gives the steepest direction; the Hessian gives the local shape.</li>
          <li>Different optimizers exploit different amounts of curvature information.</li>
          <li>SGD&apos;s noise lets it cross ridges that deterministic methods cannot.</li>
        </ul>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
