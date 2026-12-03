'use client';

import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RandomWalk1DDemo } from '@/components/Probability/RandomWalks/RandomWalk1DDemo';
import { RandomWalk2DDemo } from '@/components/Probability/RandomWalks/RandomWalk2DDemo';
import { BrownianMotionDemo } from '@/components/Probability/RandomWalks/BrownianMotionDemo';

export default function RandomWalksPage() {
  return (
    <ProbabilityPageLayout slug="random-walks">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Random Walks
        </h2>
        <p className="text-foreground/80">
          Take a step left or right by coin flip, again and again. The path that results has
          surprising structure, and in the limit it becomes Brownian motion.
        </p>
      </section>

      {/* Demo 1: 1D Random Walk */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          One-Dimensional Random Walk
        </h2>
        <p className="text-foreground/80 mb-4">
          Run many walkers stepping +1 or -1 and watch the histogram of final positions. It centers
          on zero but spreads out like √n, forming a bell curve.
        </p>
        <RandomWalk1DDemo />
        <DeepDive title="One-Dimensional Random Walk" accentColor="amber">
          <p>
            A <strong>random walk</strong> is a path formed by successive random steps. Despite
            being built from pure randomness, random walks exhibit deep mathematical structure --
            from the square-root scaling of displacement to their convergence to Brownian motion
            in the continuous limit. They appear throughout physics (diffusion, polymer chains),
            finance (stock price models), and computer science (randomized algorithms).
          </p>
          <p>
            In this section, you will explore 1D and 2D random walks, observe how the distribution
            of positions evolves over time, and see how discrete random walks give rise to
            continuous Brownian motion as the step size shrinks to zero.
          </p>
          <p>
            The simplest random walk: at each time step, a particle moves +1 or -1 with equal
            probability. Run multiple walkers simultaneously and watch the histogram of final
            positions take shape. After n steps, the expected displacement is zero but the
            typical distance from the origin grows as <strong>√n</strong>.
          </p>
          <p>
            <strong>Key insight:</strong> Although the expected position E[X<sub>n</sub>] = 0 at every step,
            the variance grows linearly: Var(X<sub>n</sub>) = n. This means the standard deviation is
            √n, so walkers drift further from the origin over time despite having no bias.
            The histogram of final positions approaches a normal distribution by the Central
            Limit Theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: 2D Random Walk */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two-Dimensional Random Walk
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch walkers step up, down, left, or right and trace their trails. The dashed circle
          grows like √n, and the trails keep doubling back over old ground.
        </p>
        <RandomWalk2DDemo />
        <DeepDive title="Two-Dimensional Random Walk" accentColor="amber">
          <p>
            Extend the walk to two dimensions: at each step the particle moves up, down, left, or
            right with equal probability. The trails create intricate fractal-like patterns. A
            remarkable result by George Polya (1921) states that a 2D random walker will return
            to the origin with probability 1 -- but in 3D and higher, this is no longer true.
          </p>
          <p>
            <strong>Key insight:</strong> The expected distance from the origin after n steps
            scales as √n, shown by the dashed circle. The 2D walk is recurrent (returns to
            the origin infinitely often), which is why the trails appear to revisit areas
            repeatedly. This property makes 2D random walks fundamentally different from their
            higher-dimensional counterparts.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Brownian Motion */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          From Random Walk to Brownian Motion
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the step size slider from large to tiny. Big steps make a jagged staircase; tiny ones
          make a path that looks smooth but is rough at every scale.
        </p>
        <BrownianMotionDemo />
        <DeepDive title="From Random Walk to Brownian Motion" accentColor="amber">
          <p>
            Brownian motion (the Wiener process) is the continuous-time limit of a random walk.
            As the step size shrinks and the number of steps grows, the discrete path converges
            to a continuous but nowhere-differentiable curve. Adjust the step size slider to see
            this transition: large steps produce a jagged staircase, while tiny steps yield a
            smooth-looking path that is actually infinitely rough at every scale.
          </p>
          <p>
            <strong>Key insight:</strong> The Donsker invariance principle (functional CLT) states
            that a properly scaled random walk converges in distribution to Brownian motion.
            The key scaling: if each step has size delta and takes time delta squared, then in the
            limit as delta approaches 0, we get a Wiener process with variance equal to t at time t.
            The dashed envelope shows the ± √t standard deviation boundary.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Square-root scaling</strong> -- after n steps the typical distance is about
            √n, not n.
          </li>
          <li>
            <strong>A bell curve emerges</strong> -- final positions become Gaussian by the Central
            Limit Theorem.
          </li>
          <li>
            <strong>Recurrence in 1D and 2D</strong> -- walks return to the origin with probability
            1; in 3D+ they escape.
          </li>
          <li>
            <strong>Brownian motion as a limit</strong> -- shrinking the steps gives the foundation
            of stochastic calculus.
          </li>
        </ul>
      </section>
    </ProbabilityPageLayout>
  );
}
