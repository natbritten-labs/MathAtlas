import React from 'react';
import type { Metadata } from 'next';
import { IntegralCalculusPageLayout } from '@/components/Calculus/Integral/IntegralCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RiemannSums } from '@/components/Calculus/Integral/Fundamental/RiemannSums';
import { AccumulationFunction } from '@/components/Calculus/Integral/Fundamental/AccumulationFunction';
import { FundamentalTheorem } from '@/components/Calculus/Integral/Fundamental/FundamentalTheorem';

export const metadata: Metadata = {
  title: 'Area and the Fundamental Theorem | Integral Calculus | MathAtlas',
  description:
    'Rectangles that fill the area under a curve, area as a function that grows, and the theorem that says slope and area undo each other: the derivative of accumulated area is the height of the curve.',
};

export default function FundamentalTheoremPage() {
  return (
    <IntegralCalculusPageLayout slug="area-and-the-fundamental-theorem">
      <PageHeader title="Area and the Fundamental Theorem" theme="indigo">
        <p>
          A derivative answers how fast something is changing. Integration turns the question around: given how fast
          something changes, how much has it changed in total? The answer is an area, found by adding up thin rectangles,
          and the fundamental theorem of calculus reveals that finding areas and finding slopes are inverse operations.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Riemann Sums"
          theme="indigo"
          description={
            <p>
              Choose a function and drag a and b. Increase the number of rectangles, switch between sampling rules, and
              press refine to keep doubling n. The small plot on the right shows every rule closing in on the same number.
            </p>
          }
        />
        <RiemannSums />
        <DeepDive title="The Definite Integral" accentColor="indigo">
          <p>
            Split [a, b] into n strips of width Δx = (b − a)/n, pick a sample point xᵢ* in each, and add up the signed
            areas of the rectangles:
          </p>
          <p className="font-mono text-sm">Sₙ = ∑ᵢ f(xᵢ*)·Δx   →   ∫ₐᵇ f(x) dx   as n → ∞.</p>
          <p>
            For a continuous f the limit exists and does not depend on how the sample points are chosen; that common
            value is the definite integral. Area below the axis counts as negative, so ∫ₐᵇ f is a net signed area. For
            x² on [0, 1] the right sum is (n + 1)(2n + 1)/(6n²), which tends to 1/3.
          </p>
          <p>
            The rules differ in how fast they converge. Left and right sums have errors proportional to 1/n; the midpoint
            and trapezoid rules, which balance the overshoot on one side of each strip against the undershoot on the
            other, have errors proportional to 1/n². Upper and lower sums, using the largest and smallest value in each
            strip, trap the integral between them for every n.
          </p>
          <p>
            Archimedes found the area under a parabola by exhaustion, filling it with ever smaller triangles, around
            250 BC. Bernhard Riemann gave the modern definition of the integral as a limit of such sums in 1854, and Gaston
            Darboux reformulated it with upper and lower sums in 1875.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Area as a Function"
          theme="indigo"
          description={
            <p>
              Let the right-hand end of the area move. Press sweep and watch A(x), the area from a to x, being drawn
              underneath: rising where f is positive, falling where it is negative, with a tangent whose slope is always f(x).
            </p>
          }
        />
        <AccumulationFunction />
        <DeepDive title="The Accumulation Function" accentColor="indigo">
          <p>Fix a base point a and let the upper limit vary. The result is a new function of x:</p>
          <p className="font-mono text-sm">A(x) = ∫ₐˣ f(t) dt.</p>
          <p>
            The variable of integration is renamed t so that it cannot be confused with the endpoint x. A(a) = 0, A
            increases on intervals where f &gt; 0 and decreases where f &lt; 0, and A has a local maximum wherever f
            changes sign from positive to negative. Its concavity follows f′: where f is increasing, A is concave up.
          </p>
          <p>
            Some important functions are defined this way. With f(t) = 1/t and a = 1, A(x) is the natural logarithm ln x.
            With f(t) = e<sup>−t²</sup> and a = 0, A(x) is (up to the factor 2/√π) the error function of statistics, which has no
            formula in terms of elementary functions; the accumulation function is its definition.
          </p>
          <p>
            Moving the base point from a to a′ changes A by the constant ∫ₐ′ᵃ f(t) dt, so all these functions have the
            same shape and the same slope. That constant is the “+ C” attached to every antiderivative.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Fundamental Theorem of Calculus"
          theme="indigo"
          description={
            <p>
              Part 1: shrink the strip width h and watch the new sliver of area become a rectangle of height f(x). Part 2:
              read f as a velocity, add up the rectangles as distances, and see the running total land exactly on F(b) − F(a).
            </p>
          }
        />
        <FundamentalTheorem />
        <DeepDive title="Slope and Area Undo Each Other" accentColor="indigo">
          <p>
            <strong>Part 1.</strong> If f is continuous, then A(x) = ∫ₐˣ f(t) dt is differentiable and A′(x) = f(x). The
            proof is the picture: A(x + h) − A(x) is the area of a strip of width h, trapped between h times the smallest
            and h times the largest value of f on [x, x + h]. Dividing by h and letting h → 0, continuity squeezes the
            quotient to f(x).
          </p>
          <p>
            <strong>Part 2.</strong> If F is any antiderivative of f (F′ = f), then
          </p>
          <p className="font-mono text-sm">∫ₐᵇ f(x) dx = F(b) − F(a).</p>
          <p>
            Proof: A and F have the same derivative, so by the mean value theorem they differ by a constant, F = A + C. Then
            F(b) − F(a) = A(b) − A(a) = A(b). In the language of motion: if f is velocity, each rectangle f(tᵢ)Δt is a short
            distance, their sum is the total displacement, and the position F records exactly that, so the trip meter at
            the end minus the reading at the start equals the area under the velocity curve.
          </p>
          <p>
            A limit of sums, which would be hard to compute, becomes two evaluations of an antiderivative: ∫₀² x² dx =
            2³/3 − 0 = 8/3, and ∫₀<sup>π</sup> sin x dx = −cos π + cos 0 = 2. Isaac Barrow published a geometric version in 1670;
            his Cambridge successor Isaac Newton and, independently, Gottfried Wilhelm Leibniz made it the engine of calculus, turning
            areas, volumes and distances into problems about antiderivatives.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>The definite integral is the limit of Riemann sums ∑ f(xᵢ*)Δx, a net signed area; every sampling rule converges to it.</li>
          <li>The accumulation function A(x) = ∫ₐˣ f(t) dt rises where f &gt; 0, falls where f &lt; 0, and peaks where f crosses zero going down.</li>
          <li>Fundamental theorem, part 1: d/dx ∫ₐˣ f(t) dt = f(x). The rate at which area accumulates is the height of the curve.</li>
          <li>Fundamental theorem, part 2: if F′ = f then ∫ₐᵇ f(x) dx = F(b) − F(a): total change is the integral of the rate of change.</li>
        </ul>
      </SummaryCard>
    </IntegralCalculusPageLayout>
  );
}
