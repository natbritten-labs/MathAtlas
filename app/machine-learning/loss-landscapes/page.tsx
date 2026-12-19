import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DescentDemo } from '@/components/MachineLearning/LossLandscapes/DescentDemo';
import { OptimizerRaceDemo } from '@/components/MachineLearning/LossLandscapes/OptimizerRaceDemo';
import { BasinsDemo } from '@/components/MachineLearning/LossLandscapes/BasinsDemo';

export const metadata: Metadata = {
  title: 'Loss Landscapes and Gradient Descent | Machine Learning | MathAtlas',
  description:
    'Gradient descent on loss surfaces you can explore: the step size at which it diverges, why narrow valleys make it zigzag, how momentum and Adam help, and how the starting point decides which minimum you reach.',
};

const LINK = 'text-module hover:underline';

export default function LossLandscapesPage() {
  return (
    <MachineLearningPageLayout slug="loss-landscapes">
      <PageHeader title="Loss Landscapes and Gradient Descent" theme="emerald">
        <p>
          A model&apos;s loss depends on its parameters, so it can be pictured as a landscape: one direction for each parameter, height for the loss. Training is a walk downhill
          on it. A real neural network has millions or billions of parameters and the landscape cannot be drawn, but the rules of the walk are the same as on the two-parameter
          surfaces below, where every step can be seen.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Walking Downhill"
          theme="emerald"
          description={<p>Choose a surface, tap to place the start, and change the step size. On the narrow valley, find the step size at which descent stops converging.</p>}
        />
        <ClientOnly minHeight={700}>
          <DescentDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The gradient ∇L is the vector of partial derivatives, and it points straight uphill. Gradient descent, proposed by Augustin-Louis Cauchy in 1847 for solving systems
          of equations, steps the other way: θ ← θ − η∇L(θ). The step size η, called the learning rate in machine learning, is the most important setting there is. Too small and
          progress crawls; too large and every step overshoots. On a quadratic bowl the boundary is exact.
        </p>
        <TheoremProof
          kind="Theorem"
          name="stable step sizes"
          accent="emerald"
          statement={
            <>
              Let L(θ) = ½ θᵀHθ with H symmetric and positive definite, with largest eigenvalue λ<sub>max</sub>. Gradient descent with step η converges to the minimum from every
              start if and only if 0 &lt; η &lt; 2/λ<sub>max</sub>.
            </>
          }
        >
          <p>
            The gradient is Hθ, so one step gives θ ← (I − ηH)θ. Write θ in the eigenvectors of H: the component along an eigenvector with eigenvalue λ is multiplied by (1 − ηλ)
            at every step.
          </p>
          <Formula>
            θ<sub>t</sub> along v<sub>λ</sub> = (1 − ηλ)<sup>t</sup> × (its starting value).
          </Formula>
          <p>
            All components shrink to zero exactly when |1 − ηλ| &lt; 1 for every eigenvalue λ, that is 0 &lt; ηλ &lt; 2. The binding case is the largest eigenvalue. Near any
            smooth minimum the loss is close to such a quadratic, with H its Hessian, so the same limit governs the last stage of any descent.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The proof also explains the zigzag. The narrow valley has curvatures 0.5 and 5. A step size safe for the steep direction (below 0.4) shrinks the shallow direction by a
          factor of only 1 − 0.5η per step, at best 0.8. The ratio λ<sub>max</sub>/λ<sub>min</sub>, the condition number, measures how badly shaped the problem is.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Momentum and Adam"
          theme="emerald"
          description={<p>Three optimisers race from the same start. Change the shared step size and the momentum β, or tap to move the start.</p>}
        />
        <ClientOnly minHeight={860}>
          <OptimizerRaceDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Boris Polyak&apos;s heavy-ball method (1964) adds momentum: each step continues in the direction of the previous ones, like a ball that keeps rolling. Across the valley
          the gradients alternate in sign and cancel; along it they agree and accumulate. Adam (Diederik Kingma and Jimmy Ba, 2014) keeps running averages of each parameter&apos;s
          gradient and squared gradient and divides one by the square root of the other, so every parameter takes steps of a similar size whatever its curvature. Adam and its
          variants train most large neural networks today.
        </p>
        <DeepDive title="Stochastic gradients" accentColor="emerald">
          <p>
            In real training the loss is an average over millions of examples, and computing its exact gradient at every step would be far too slow. Stochastic gradient descent
            estimates the gradient from a small random minibatch instead. The estimate is right on average and noisy in each step. The idea goes back to Herbert Robbins and Sutton
            Monro&apos;s stochastic approximation (1951). The noise is not only a cost: it lets training escape saddle points and shallow basins, as the basins demo below shows.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Which Valley?"
          theme="emerald"
          description={<p>Each colour marks the starts that drain into one minimum. Tap a start, then add gradient noise and press &ldquo;New noise&rdquo; a few times.</p>}
        />
        <ClientOnly minHeight={700}>
          <BasinsDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A loss that is not convex can have many minima, and gradient descent finds the one whose basin it starts in. For linear and logistic regression the loss is convex and
          there is only one valley; see <ModuleLink href="/optimization">Optimization</ModuleLink>. For neural networks it is not, and yet training works far better than the
          picture of a landscape full of traps would suggest. In very many dimensions a critical point is much more likely to be a saddle, with some directions still going down,
          than a minimum; Yann Dauphin and colleagues argued in 2014 that saddles, not bad local minima, are the main obstacle. Large networks also have many different minima that
          fit the training data about equally well.
        </p>
        <DeepDive title="Why not use the curvature directly?" accentColor="emerald">
          <p>
            Newton&apos;s method steps θ ← θ − H⁻¹∇L, rescaling every direction by its curvature, and on a quadratic it jumps to the minimum in one step. But a network with n
            parameters has an n × n Hessian: for a billion parameters, 10¹⁸ entries. Momentum and Adam are cheap stand-ins that use only gradients. Adam&apos;s per-parameter scaling
            is a crude diagonal approximation of what Newton&apos;s method does exactly.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Gradient descent steps against the gradient: θ ← θ − η∇L(θ).</li>
          <li>On a quadratic it converges exactly when η &lt; 2/λ<sub>max</sub>; a large ratio of curvatures makes it zigzag and crawl.</li>
          <li>Momentum accumulates consistent directions; Adam scales each parameter&apos;s step by its gradient history.</li>
          <li>On a non-convex loss the start decides the minimum; gradient noise lets training move between basins.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/machine-learning/backpropagation" className={LINK}>
            Backpropagation
          </Link>{' '}
          for how the gradient of a network is computed, <ModuleLink href="/optimization">Optimization</ModuleLink> for convexity and convergence rates, and{' '}
          <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink> for gradients and Hessians.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
