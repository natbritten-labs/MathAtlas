import React from 'react';
import type { Metadata } from 'next';
import { IntegralCalculusPageLayout } from '@/components/Calculus/Integral/IntegralCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SimpsonParabolas } from '@/components/Calculus/Integral/Numerical/SimpsonParabolas';
import { ErrorRace } from '@/components/Calculus/Integral/Numerical/ErrorRace';
import { MonteCarloArea } from '@/components/Calculus/Integral/Numerical/MonteCarloArea';

export const metadata: Metadata = {
  title: 'Numerical Integration | Integral Calculus | MathAtlas',
  description:
    'Rectangles, trapezoids and Simpson’s parabolas drawn as the shapes they integrate; a log–log race between the rules that shows their orders of accuracy and where they break down; and Monte Carlo integration by throwing darts.',
};

export default function NumericalIntegrationPage() {
  return (
    <IntegralCalculusPageLayout slug="numerical-integration">
      <PageHeader title="Numerical Integration" theme="indigo">
        <p>
          Most integrals have no formula, and the ones that do are often easier to compute without it. A
          computer integrates by sampling the function at a handful of points and adding up a weighted sum.
          Which points, which weights, and how fast the answer improves as the samples multiply: that is the
          whole subject, and the differences between rules are dramatic.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Rectangles, Trapezoids, Parabolas"
          theme="indigo"
          description={
            <p>
              Pick a rule and see the shape it really integrates. Raise n and compare the errors; the dashed
              arcs are Simpson’s parabolas, one through each three samples.
            </p>
          }
        />
        <SimpsonParabolas />
        <DeepDive title="Why Parabolas Win" accentColor="indigo">
          <p>
            With n panels of width h = (b − a)/n, the classic error estimates for a smooth f are
          </p>
          <ul className="list-disc space-y-1 pl-5 font-mono text-sm">
            <li>left or right sum: about (b − a)·h·f′/2</li>
            <li>midpoint: (b − a)·h²·f″(ξ)/24</li>
            <li>trapezoid: −(b − a)·h²·f″(ξ)/12</li>
            <li>Simpson: −(b − a)·h⁴·f⁽⁴⁾(ξ)/180</li>
          </ul>
          <p>
            for some ξ in [a, b] (for the left sum, f′ is an average value). The midpoint and trapezoid errors
            have opposite signs and the midpoint’s is half the size, so the blend (2M + T)/3 cancels the h²
            terms. That blend is Simpson’s rule. It integrates every cubic exactly, one degree more than the
            parabolas it is built from, because the cubic’s misfit is odd about each panel pair’s centre and
            cancels.
          </p>
          <p>
            The rule carries Thomas Simpson’s name from his 1743 book, but it is older. Bonaventura Cavalieri
            and James Gregory used it in the seventeenth century, and Johannes Kepler’s 1615 rule for gauging the
            volume of wine barrels is the same formula applied to a solid.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Race"
          theme="indigo"
          description={
            <p>
              Run the race as n doubles from 2 to 1024. On these axes an error proportional to n⁻ᵖ is a
              straight line of slope −p. Then try the rough and the periodic functions.
            </p>
          }
        />
        <ErrorRace />
        <DeepDive title="Orders of Accuracy, and Their Fine Print" accentColor="indigo">
          <p>
            A rule has order p if its error behaves like C·n⁻ᵖ, so that doubling n divides the error by 2ᵖ:
            by 2 for the left sum, 4 for the midpoint and trapezoid rules, and 16 for Simpson. On log–log
            axes the order is the slope. Every rule eventually meets the floor of floating-point arithmetic:
            numbers carry about 16 significant digits, and errors near 10⁻¹⁶ are rounding noise.
          </p>
          <p>
            The orders are promises with conditions. Simpson’s error estimate needs a bounded fourth
            derivative. For √x the first derivative is already infinite at 0, and the error is dominated by
            the first panel, where every rule except the left sum falls to order about 1.5. A corner, as in
            |x − 0.3|, holds Simpson to order 2. Before the panels are fine enough to see a function’s features,
            as with the sharp peak of 1/(1 + 25x²), the rates do not apply at all.
          </p>
          <p>
            Periodic functions break the rules the other way. The Euler–Maclaurin formula expands the
            trapezoid rule’s error in powers h², h⁴, h⁶, …, with coefficients that are differences of odd
            derivatives at the two ends. Over a full period those differences are all zero, so the error falls
            faster than any power of n, exponentially for analytic functions. Trefethen and Weideman surveyed
            this “exponentially convergent trapezoidal rule” in 2014. The same expansion powers Romberg
            integration, which repeatedly cancels the leading error term.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Throwing Darts"
          theme="indigo"
          description={
            <p>
              Throw random darts at a box and count the fraction under the curve. Watch the running estimate
              wander inside a funnel that narrows only like 1/√N.
            </p>
          }
        />
        <MonteCarloArea />
        <DeepDive title="Why Anyone Uses Monte Carlo" accentColor="indigo">
          <p>
            With N darts and a true hit fraction p, the number of hits is binomial, so the estimate (box
            area)·(hits/N) has standard error (box area)·√(p(1 − p)/N). Halving the error takes four times as
            many darts; one more correct digit takes a hundred times as many. In one dimension that is
            hopeless next to Simpson’s rule, as the comparison in the demo shows.
          </p>
          <p>
            The point is that the 1/√N rate does not depend on the dimension. A grid rule with n points per
            axis needs nᵈ points in d dimensions, so Simpson’s error, h⁴, becomes N<sup>−4/d</sup> in terms of the total
            number of points N, worse than Monte Carlo once d is above 8. Integrals over hundreds of
            dimensions, in physics, statistics and finance, are done by random sampling or its refinements.
          </p>
          <p>
            The method was named and developed at Los Alamos in the late 1940s by Stanisław Ulam, John von
            Neumann and Nicholas Metropolis; Metropolis and Ulam’s paper “The Monte Carlo Method” appeared in
            1949.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>Every rule integrates a simple shape exactly: rectangles, trapezoids, or Simpson’s parabolas through three samples.</li>
          <li>On smooth functions the errors fall like n⁻¹, n⁻² and n⁻⁴, straight lines of slope −1, −2 and −4 on a log–log plot.</li>
          <li>Rates assume smoothness: a corner or an infinite derivative slows Simpson down, while periodicity makes the trapezoid rule spectacular.</li>
          <li>Monte Carlo error shrinks only like 1/√N, but in any dimension, which is why high-dimensional integrals use it.</li>
        </ul>
      </SummaryCard>
    </IntegralCalculusPageLayout>
  );
}
