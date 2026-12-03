'use client';

import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import {
  RiemannSumsDemo,
  UpperLowerSums,
  IntegrabilityConditions,
  FundamentalTheoremDemo,
  ImproperIntegrals,
} from '@/components/RealAnalysis/integration';

export default function IntegrationPage() {
  return (
    <RealAnalysisPageLayout slug="integration">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Building the Integral from Rectangles
        </h2>
        <p className="text-foreground/80">
          An integral is an area built from rectangles. Make the rectangles thinner below
          and watch the estimates close in on one answer, or fail to.
        </p>
      </section>

      {/* Demo 1: Riemann Sums */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Riemann Sums
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose left, right, midpoint, or random sample points, then add rectangles.
          Every choice closes in on the same area.
        </p>
        <RiemannSumsDemo />
        <DeepDive title="Riemann Sums" accentColor="emerald">
          <p>
            The Riemann integral is built from approximating areas with rectangles.
            We partition an interval, form upper and lower sums, and take limits as
            the partition becomes finer. A function is <strong>Riemann integrable</strong> when
            the upper and lower integrals agree.
          </p>
          <p>
            Approximate the integral by summing rectangle areas. Choose left, right, midpoint,
            or random sample points. Watch convergence as you increase the number of rectangles.
          </p>
          <p>
            <strong>Key insight:</strong> Regardless of how sample points are chosen within each
            subinterval, the Riemann sum converges to the same value for integrable functions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Upper and Lower Sums */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Upper and Lower Darboux Sums
        </h2>
        <p className="text-foreground/80 mb-4">
          Add subintervals and watch the upper and lower sums squeeze together.
        </p>
        <UpperLowerSums />
        <DeepDive title="Upper and Lower Darboux Sums" accentColor="emerald">
          <p>
            The upper sum uses supremums, the lower sum uses infimums. For integrable functions,
            they squeeze together as the partition refines.
          </p>
          <p>
            <strong>Key insight:</strong> A bounded function f is integrable on [a, b] if and only if
            for every &epsilon; &gt; 0, there exists a partition P with U(f, P) - L(f, P) &lt; &epsilon;.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Integrability Conditions */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          When is a Function Integrable?
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare Thomae&apos;s function T(x) with the Dirichlet function D(x) as you add
          subintervals. One gap shrinks toward zero; the other never does.
        </p>
        <IntegrabilityConditions />
        <DeepDive title="When is a Function Integrable?" accentColor="emerald">
          <p>
            Continuous functions are always integrable. But what about discontinuous functions?
            Explore the surprising integrability of Thomae&apos;s function and the failure of
            the Dirichlet function.
          </p>
          <p>
            <strong>Key insight:</strong> By Lebesgue&apos;s criterion, a bounded function is Riemann
            integrable if and only if its set of discontinuities has measure zero.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Fundamental Theorem of Calculus */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Fundamental Theorem of Calculus
        </h2>
        <p className="text-foreground/80 mb-4">
          Move x and watch the accumulated area F(x) grow. The slope of F always matches
          the height of f at x.
        </p>
        <FundamentalTheoremDemo />
        <DeepDive title="The Fundamental Theorem of Calculus" accentColor="emerald">
          <p>
            The FTC connects differentiation and integration: the derivative of the accumulation
            function F(x) = &int;[a,x] f(t) dt equals f(x). See this relationship in action.
          </p>
          <p>
            <strong>Key insight:</strong> If f is continuous and F(x) = &int;[a,x] f(t) dt,
            then F&apos;(x) = f(x). Integration and differentiation are inverse operations.
          </p>
          <p>
            <strong>FTC Part 2</strong> &mdash; if F is an antiderivative of f on [a, b],
            then &int;[a,b] f(x) dx = F(b) - F(a)
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Improper Integrals */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Improper Integrals
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a function and push the upper bound toward infinity. The partial integrals
          either level off or keep growing.
        </p>
        <ImproperIntegrals />
        <DeepDive title="Improper Integrals" accentColor="emerald">
          <p>
            What happens when integration limits extend to infinity or the integrand is unbounded?
            Some improper integrals converge to finite values, others diverge. The convergence
            behavior often mirrors that of infinite series.
          </p>
          <p>
            <strong>Key insight:</strong> Improper integrals are defined as limits of proper
            integrals. The comparison test for integrals parallels the comparison test for series,
            linking the two convergence theories.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A function is integrable when upper and lower sums can be squeezed together.</li>
          <li>The rate of change of accumulated area is the height of the curve.</li>
          <li>Integrals can be computed with antiderivatives: F(b) - F(a).</li>
          <li>Riemann integrable means bounded with a measure-zero set of discontinuities.</li>
        </ul>
      </section>
    </RealAnalysisPageLayout>
  );
}
