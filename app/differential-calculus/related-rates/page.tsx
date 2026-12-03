import React from 'react';
import type { Metadata } from 'next';
import { DifferentialCalculusPageLayout } from '@/components/Calculus/Differential/DifferentialCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ImplicitTangents } from '@/components/Calculus/Differential/RelatedRates/ImplicitTangents';
import { SlidingLadder } from '@/components/Calculus/Differential/RelatedRates/SlidingLadder';
import { FillingTank } from '@/components/Calculus/Differential/RelatedRates/FillingTank';

export const metadata: Metadata = {
  title: 'Implicit Differentiation and Related Rates | Differential Calculus | MathAtlas',
  description:
    'Slopes of curves that are not graphs, a ladder sliding down a wall, and water rising in tanks of every shape: differentiate the equation that ties quantities together and you get the equation that ties their rates.',
};

export default function RelatedRatesPage() {
  return (
    <DifferentialCalculusPageLayout slug="related-rates">
      <PageHeader title="Implicit Differentiation and Related Rates" theme="blue">
        <p>
          Many quantities are not given as y = f(x) but are tied together by an equation: a point on a circle, the two
          ends of a ladder, the depth and volume of water in a tank. Differentiate the equation itself, using the chain
          rule wherever a quantity depends on another, and you get a new equation that ties their rates of change
          together.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Tangents to Implicit Curves"
          theme="blue"
          description={
            <p>
              Each curve is the set of points where F(x, y) = 0, and most of them fail the vertical line test. Drag the
              point around the curve to see its tangent, computed from the slope formula −F<sub>x</sub>/F<sub>y</sub>, and the gradient arrow
              standing perpendicular to it. Type your own F to explore.
            </p>
          }
        />
        <ImplicitTangents />
        <DeepDive title="Implicit Differentiation" accentColor="blue">
          <p>
            Near most of its points, a curve F(x, y) = 0 looks like the graph of some function y(x), even when no formula
            for y(x) is available. Differentiate F(x, y(x)) = 0 with the chain rule:
          </p>
          <p className="font-mono text-sm">F<sub>x</sub> + F<sub>y</sub> · dy/dx = 0,   so   dy/dx = −F<sub>x</sub> / F<sub>y</sub>   (where F<sub>y</sub> ≠ 0).</p>
          <p>
            For the circle x² + y² = 4, differentiating term by term gives 2x + 2y·y′ = 0, so y′ = −x/y. At (√2, √2) the
            slope is −1; at (2, 0) the formula divides by zero, and the tangent is vertical. The <em>implicit function
            theorem</em> makes this precise: where F<sub>y</sub> ≠ 0, the curve really is the graph of a differentiable y(x) nearby.
          </p>
          <p>
            Where both partial derivatives vanish, the formula gives 0/0 and the curve may misbehave: the folium of
            Descartes, x³ + y³ = 3xy, crosses itself at the origin, and the lemniscate does the same. Descartes proposed
            the folium in 1638 as a challenge to Fermat, whose tangent method handled it with ease.
          </p>
          <p>
            The pair (F<sub>x</sub>, F<sub>y</sub>) is the <em>gradient</em> ∇F. Moving along the curve keeps F constant, so the direction of
            motion has no component along ∇F: the gradient is always perpendicular to the curve. This is the starting
            point for level curves and steepest ascent in several variables.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Sliding Ladder"
          theme="blue"
          description={
            <p>
              The foot of a ladder is pulled away from a wall at a steady speed. Press pull and watch the top: slow at
              first, then faster and faster as it nears the floor. Turn on the envelope to see the curve the ladder sweeps
              out.
            </p>
          }
        />
        <SlidingLadder />
        <DeepDive title="Related Rates" accentColor="blue">
          <p>
            Let the foot be x metres from the wall and the top y metres up. Both change with time t, but the ladder’s length
            does not:
          </p>
          <p className="font-mono text-sm">x(t)² + y(t)² = L².</p>
          <p>Differentiate both sides with respect to t, using the chain rule on each square:</p>
          <p className="font-mono text-sm">2x·dx/dt + 2y·dy/dt = 0   ⇒   dy/dt = −(x/y)·dx/dt.</p>
          <p>
            For a 5 m ladder with its foot 3 m out, pulled at 0.5 m/s, the top is 4 m up and falls at (3/4)(0.5) = 0.375
            m/s. With the foot 4.8 m out the top is 1.4 m up and falls at about 1.71 m/s, and the ratio x/y has no upper
            bound as y → 0.
          </p>
          <p>
            The recipe for any related-rates problem is the same: write the equation that links the quantities at every
            instant, differentiate it with respect to time, then substitute the values at the instant you care about.
            Substituting before differentiating is the classic mistake; it freezes quantities that are really changing.
          </p>
          <p>
            Each position of the ladder is a segment from (x, 0) to (0, y). The curve that touches every one of them, their{' '}
            <em>envelope</em>, is the astroid x<sup>2/3</sup> + y<sup>2/3</sup> = L<sup>2/3</sup>, parametrised as (L cos³θ, L sin³θ).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Filling a Tank"
          theme="blue"
          description={
            <p>
              Water pours in at a constant rate, but the level does not rise at a constant rate. Pick a vessel, press pour,
              and compare how fast the surface climbs with the size of the glowing cross-section at the top of the water.
            </p>
          }
        />
        <FillingTank />
        <DeepDive title="Volume, Depth and Cross-Section" accentColor="blue">
          <p>
            If A(h) is the area of the horizontal cross-section at height h, the volume of water at depth h is V(h) = ∫₀ʰ
            A(s) ds. Raising the level by a thin layer dh adds about A(h)·dh of water, so dV/dh = A(h) (this is the
            fundamental theorem of calculus in disguise). By the chain rule,
          </p>
          <p className="font-mono text-sm">dV/dt = A(h)·dh/dt   ⇒   dh/dt = Q / A(h).</p>
          <p>
            For a cylinder A is constant, so the level rises at a constant rate. For a cone with its point down, r = kh and
            V = πk²h³/3; with constant inflow, h grows like the cube root of t, very fast at first and then ever more
            slowly. In a sphere the level slows down until the widest point, then speeds up again.
          </p>
          <p>
            The reasoning runs the other way too. A graph of h(t), or of dh/dt, determines the shape of the vessel: the
            wider the vessel at height h, the more slowly the level rises there. This is the idea behind a graduated
            measuring jug with uneven markings, and behind tapered water clocks: the ancient Egyptian clepsydra at
            Karnak, from around 1400 BC, has sloping sides so that its water level would fall at a more nearly steady rate.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>For a curve F(x, y) = 0, differentiating with the chain rule gives dy/dx = −F<sub>x</sub>/F<sub>y</sub> wherever F<sub>y</sub> ≠ 0.</li>
          <li>The gradient (F<sub>x</sub>, F<sub>y</sub>) is perpendicular to the curve; where both partials vanish the curve can cross itself.</li>
          <li>Related rates: differentiate the equation that links the quantities with respect to time, then substitute values.</li>
          <li>A ladder’s top falls at −(x/y)·dx/dt, and water rises at Q/A(h): the geometry sets the rate.</li>
        </ul>
      </SummaryCard>
    </DifferentialCalculusPageLayout>
  );
}
