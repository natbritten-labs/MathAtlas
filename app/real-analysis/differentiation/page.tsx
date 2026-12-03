'use client';

import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import {
  DerivativeDefinition,
  MeanValueTheorem,
  RollesTheorem,
  DifferentiabilityContinuity,
  TaylorPolynomials,
} from '@/components/RealAnalysis/differentiation';

export default function DifferentiationPage() {
  return (
    <RealAnalysisPageLayout slug="differentiation">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Derivative as a Limit
        </h2>
        <p className="text-foreground/80">
          The derivative is the slope you see when you zoom in until a curve looks
          straight. Shrink the gaps below and watch slopes, tangents, and polynomial
          approximations appear.
        </p>
      </section>

      {/* Demo 1: Derivative Definition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Derivative as a Limit
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a function and a point a, then shrink h. The secant line swings into the
          tangent, and its slope closes in on f&apos;(a).
        </p>
        <DerivativeDefinition />
        <DeepDive title="The Derivative as a Limit" accentColor="emerald">
          <p>
            The derivative measures instantaneous rate of change. It&apos;s defined as
            a limit of difference quotients: f&apos;(a) = lim<sub>h&rarr;0</sub> [f(a + h) - f(a)] / h.
            We&apos;ll explore when this limit exists, prove the Mean Value Theorem,
            and discover the surprising ways that differentiability relates to continuity.
          </p>
          <p>
            Watch secant lines approach the tangent line as h &rarr; 0. The slope of the
            secant line converges to the derivative.
          </p>
          <p>
            <strong>Key insight:</strong> The derivative exists only when the left and right
            difference quotients agree in the limit, making it a fundamentally two-sided concept.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Mean Value Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Mean Value Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the interval endpoints and find c, where the tangent runs parallel to the
          secant from a to b.
        </p>
        <MeanValueTheorem />
        <DeepDive title="Mean Value Theorem" accentColor="emerald">
          <p>
            For a differentiable function on [a, b], there&apos;s always a point c where the
            tangent line is parallel to the secant connecting the endpoints. This theorem is
            the workhorse of differential calculus, powering results from L&apos;Hopital&apos;s
            rule to the Fundamental Theorem of Calculus.
          </p>
          <p>
            <strong>Key insight:</strong> If f is continuous on [a, b] and differentiable on (a, b),
            then f&apos;(c) = [f(b) - f(a)] / (b - a) for some c in (a, b).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Rolle's Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Rolle&apos;s Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a function and set an interval where f(a) = f(b). A horizontal tangent
          always shows up in between.
        </p>
        <RollesTheorem />
        <DeepDive title="Rolle&apos;s Theorem" accentColor="emerald">
          <p>
            A special case of MVT: when f(a) = f(b), there must be a point c where
            f&apos;(c) = 0 (horizontal tangent). Rolle&apos;s theorem is both the stepping
            stone to the MVT and a powerful tool for counting roots of derivatives.
          </p>
          <p>
            <strong>Key insight:</strong> Rolle&apos;s Theorem is the geometric statement that
            a smooth curve returning to the same height must have a horizontal tangent somewhere
            in between.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Differentiability and Continuity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Differentiability vs Continuity
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a function and shrink h with the left and right secants showing. Where
          their slopes disagree, there is no derivative.
        </p>
        <DifferentiabilityContinuity />
        <DeepDive title="Differentiability vs Continuity" accentColor="emerald">
          <p>
            Differentiability implies continuity, but not vice versa. Explore corners,
            cusps, and vertical tangents where continuous functions fail to be differentiable.
          </p>
          <p>
            <strong>Key insight:</strong> If f is differentiable at a, then f is continuous at a.
            The converse is false &mdash; |x| at x = 0 is the classic counterexample.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Taylor Polynomials */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Taylor Polynomials
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a function and raise the degree. The polynomial hugs the curve over a wider
          and wider stretch.
        </p>
        <TaylorPolynomials />
        <DeepDive title="Taylor Polynomials" accentColor="emerald">
          <p>
            Higher-order derivatives give us polynomial approximations that match a function&apos;s
            behavior near a point. Watch convergence as degree increases.
          </p>
          <p>
            <strong>Key insight:</strong> An n-times differentiable function can be approximated by
            a polynomial plus a remainder term whose size is controlled by the (n+1)-th derivative.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Somewhere in (a, b), the slope equals the average slope from a to b.</li>
          <li>If f(a) = f(b), the curve has a horizontal tangent in between.</li>
          <li>Differentiable functions are continuous, but not the other way round.</li>
          <li>Taylor polynomials approximate a function with a controlled error.</li>
        </ul>
      </section>
    </RealAnalysisPageLayout>
  );
}
