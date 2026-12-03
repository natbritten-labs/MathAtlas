import React from 'react';
import type { Metadata } from 'next';
import { VectorCalculusPageLayout } from '@/components/Calculus/Vector/VectorCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GradientAscent } from '@/components/Calculus/Vector/Optimization/GradientAscent';
import { SecondDerivativeTest } from '@/components/Calculus/Vector/Optimization/SecondDerivativeTest';
import { LagrangeMultipliers } from '@/components/Calculus/Vector/Optimization/LagrangeMultipliers';

export const metadata: Metadata = {
  title: 'Gradients and Optimization | Vector Calculus | MathAtlas',
  description:
    'Interactive optimisation in two variables: hikers climbing by gradient ascent, critical points classified by the second-derivative test, and Lagrange multipliers on a constraint curve.',
};

export default function GradientsAndOptimizationPage() {
  return (
    <VectorCalculusPageLayout slug="gradients-and-optimization">
      <PageHeader title="Gradients and Optimization" theme="purple">
        <p>
          The gradient is a compass that always points uphill. Follow it and you climb; walk against it and you
          descend, which is how machines learn. Where it vanishes you are at a peak, a pit or a pass, and the second
          derivatives tell you which. And when you are confined to a path, the best point on it is where the gradient
          of the landscape lines up with the gradient of the path.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Hikers on a Landscape"
          theme="purple"
          description={
            <p>
              Click the map to drop hikers who follow the gradient. Change the step size to see them creep, zig-zag
              or fly off, and switch on the basins to see which starting points lead to which summit.
            </p>
          }
        />
        <GradientAscent />
        <DeepDive title="Steepest Ascent and Descent" accentColor="purple">
          <p>
            Since D<sub>u</sub> f = ∇f · u = |∇f| cos θ, the direction of fastest increase is u = ∇f/|∇f|, and the fastest
            decrease is the opposite way. Gradient ascent repeats the step
          </p>
          <p className="text-center font-mono">(x, y) ← (x, y) + η ∇f(x, y)</p>
          <p>
            with a fixed step size η (descent uses −η∇f). Augustin-Louis Cauchy proposed this method of steepest
            descent in 1847, for solving systems of equations. Today, with millions of variables instead of two, it
            is how neural networks are trained.
          </p>
          <p>
            The step size matters. Near a minimum f looks like a bowl with curvatures λ₁ ≥ λ₂ &gt; 0 (the
            eigenvalues of the Hessian). Along each principal direction the error is multiplied by 1 − ηλ at every
            step, so descent converges only if η &lt; 2/λ₁, and progress along the shallow direction is governed by
            the factor 1 − ηλ₂. When λ₁/λ₂ is large (a long narrow valley) any η small enough to be stable across the
            valley crawls along it, and a slightly larger one makes the path zig-zag from wall to wall.
            Rosenbrock’s banana function (1960) was designed to show exactly this.
          </p>
          <p>
            Each summit drains a basin of starting points. Himmelblau’s function has four minima, and the basin
            picture shows the plane carved into four regions whose boundaries run through the saddle points and the
            local maximum between them.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Second-Derivative Test"
          theme="purple"
          description={
            <p>
              Every critical point is found and marked by type. Click one to overlay its quadratic approximation, then
              morph the surface into it. Try the monkey saddle and x⁴ + y⁴, where the test has nothing to say.
            </p>
          }
        />
        <SecondDerivativeTest />
        <DeepDive title="Bowls, Domes and Saddles" accentColor="purple">
          <p>
            At a critical point ∇f = 0, so the tangent plane is horizontal and the first interesting term of Taylor’s
            formula is quadratic:
          </p>
          <p className="text-center font-mono">f(a + h, b + k) ≈ f(a, b) + ½(f<sub>xx</sub> h² + 2f<sub>xy</sub> hk + f<sub>yy</sub> k²)</p>
          <p>
            The matrix of second partials is the Hessian, named after Otto Hesse. Completing the square in the
            quadratic form gives the test. Let D = f<sub>xx</sub> f<sub>yy</sub> − f<sub>xy</sub>². If D &gt; 0 and f<sub>xx</sub> &gt; 0 the quadric is a
            bowl and f has a local minimum; if D &gt; 0 and f<sub>xx</sub> &lt; 0 it is a dome and f has a local maximum; if
            D &lt; 0 it curves up one way and down the other, a saddle. In terms of eigenvalues, D is their product:
            same signs give an extremum, opposite signs a saddle.
          </p>
          <p>
            If D = 0 the quadric is flat in some direction and the cubic or quartic terms take over. The test is then
            silent, and genuinely so: x⁴ + y⁴ has a minimum at the origin, −x⁴ − y⁴ a maximum, and the monkey saddle
            x³ − 3xy² a saddle with three valleys for a monkey’s legs and tail, yet all three have every second
            partial equal to zero there.
          </p>
          <p>
            To find the critical points at all, the demo runs Newton’s method on the system f<sub>x</sub> = 0, f<sub>y</sub> = 0 from a
            grid of starting points. Each Newton step solves a linear system with the Hessian as its matrix, the same
            matrix the test then inspects.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Lagrange Multipliers"
          theme="purple"
          description={
            <p>
              Slide the point along the constraint curve and watch the two gradient arrows. Where f is largest or
              smallest on the curve, they line up and the dashed level curve just touches the constraint.
            </p>
          }
        />
        <LagrangeMultipliers />
        <DeepDive title="Why the Gradients Line Up" accentColor="purple">
          <p>
            To maximise f(x, y) subject to g(x, y) = c, move along the constraint curve. The rate of change of f along
            it is ∇f · T, where T is the unit tangent. At a constrained maximum or minimum this must be zero, so ∇f is
            perpendicular to the curve. But ∇g is perpendicular to the curve too, because the curve is a level set of
            g. Two vectors perpendicular to the same line in the plane are parallel:
          </p>
          <p className="text-center font-mono">∇f = λ ∇g,  g(x, y) = c</p>
          <p>
            Three equations for x, y and λ. Joseph-Louis Lagrange used the method in his Mécanique analytique of
            1788. For f = xy on x² + y² = 1 they give y = 2λx, x = 2λy, so x² = y² = ½: maxima ½ at (±1/√2, ±1/√2)
            with matching signs, minima −½ where the signs differ.
          </p>
          <p>
            The multiplier is more than a by-product. If M(c) is the best value of f on g = c, then dM/dc = λ: it
            measures how much the optimum improves per unit of extra constraint. In the fence problem, λ = 1 says
            one more unit of fencing buys about one more unit of area. Economists call λ a shadow price.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The gradient points in the direction of steepest ascent; gradient descent steps against it.</li>
          <li>
            Fixed-step descent is stable only if η is below 2 divided by the largest curvature, so narrow valleys force
            small steps and slow zig-zags.
          </li>
          <li>
            At a critical point, D = f<sub>xx</sub> f<sub>yy</sub> − f<sub>xy</sub>² &gt; 0 gives a max or min (by the sign of f<sub>xx</sub>), D &lt; 0 a
            saddle, and D = 0 says nothing.
          </li>
          <li>
            On a constraint g = c, extrema of f occur where ∇f = λ∇g: the level curve of f touches the constraint.
          </li>
        </ul>
      </SummaryCard>
    </VectorCalculusPageLayout>
  );
}
