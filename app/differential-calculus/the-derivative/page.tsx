import React from 'react';
import type { Metadata } from 'next';
import { DifferentialCalculusPageLayout } from '@/components/Calculus/Differential/DifferentialCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DerivativeTracer } from '@/components/Calculus/Differential/Derivative/DerivativeTracer';
import { DrawYourOwn } from '@/components/Calculus/Differential/Derivative/DrawYourOwn';
import { ShapeOfAGraph } from '@/components/Calculus/Differential/Derivative/ShapeOfAGraph';

export const metadata: Metadata = {
  title: 'The Derivative | Differential Calculus | MathAtlas',
  description:
    'Slope at every point becomes a new function: trace f′ with a moving tangent, draw any curve and watch its derivative appear, and read the shape of a graph from f′ and f″.',
};

export default function TheDerivativePage() {
  return (
    <DifferentialCalculusPageLayout slug="the-derivative">
      <PageHeader title="The Derivative" theme="blue">
        <p>
          A tangent line has a slope at one point. Slide the point along the curve and the slope changes with it, so
          slope itself becomes a function of x. That new function is the derivative, f′, and it describes the original
          graph: where it climbs, where it falls, and where it turns.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Tracing f′"
          theme="blue"
          description={
            <p>
              A point sweeps along the curve carrying its tangent. Underneath, the tangent’s slope is plotted at the same
              x, and the trail it leaves is the graph of f′. Drag to steer it, and try |x| and x<sup>2/3</sup> to see where a
              slope fails to exist.
            </p>
          }
        />
        <DerivativeTracer />
        <DeepDive title="The Derivative as a Function" accentColor="blue">
          <p>The derivative of f is the function whose value at each x is the slope of the tangent there:</p>
          <p className="font-mono text-sm">f′(x) = lim<sub>h → 0</sub> [f(x + h) − f(x)]/h,</p>
          <p>
            defined wherever that limit exists. Other notations say the same thing: dy/dx, df/dx and (d/dx) f(x) come from
            Leibniz and record the ratio of tiny changes; f′ and f″ come from Lagrange; physicists also write ẏ, Newton’s
            dot, for a rate in time.
          </p>
          <p>
            Working the limit for x³ shows the pattern: (x + h)³ − x³ = 3x²h + 3xh² + h³, so the quotient is 3x² + 3xh + h²,
            which tends to 3x². For sin x the identity sin(x + h) − sin x = sin x (cos h − 1) + cos x sin h, together with
            sin h/h → 1 and (cos h − 1)/h → 0, gives cos x.
          </p>
          <p>
            A derivative can fail to exist in three typical ways. At a <em>corner</em> such as |x| at 0, the one-sided slopes
            are both finite but differ (−1 and 1). At a <em>cusp</em> such as x<sup>2/3</sup> at 0, they run off to −∞ and +∞. At a{' '}
            <em>vertical tangent</em> such as ∛x at 0, both sides run to the same infinity. A function that is
            differentiable at a point is always continuous there, but the converse fails: |x| is continuous everywhere.
            Weierstrass presented a function to the Berlin Academy in 1872 that is continuous everywhere and differentiable nowhere.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Draw Your Own"
          theme="blue"
          description={
            <p>
              Draw any curve in the top panel with a mouse or a finger. Its derivative appears underneath as you draw,
              green where your curve climbs and rose where it falls. Every peak and valley sits directly over a zero of f′.
            </p>
          }
        />
        <DrawYourOwn />
        <DeepDive title="Reading f′ From a Picture" accentColor="blue">
          <p>Sketching f′ from the graph of f needs no formula, only these facts:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Where f rises, f′ &gt; 0; where f falls, f′ &lt; 0.</li>
            <li>At a smooth peak or valley the tangent is horizontal, so f′ = 0 there.</li>
            <li>Where f is locally steepest, f′ has a peak or valley of its own; those points are typically the inflection points of f.</li>
            <li>A straight stretch of f gives a constant stretch of f′; a corner in f gives a jump in f′.</li>
          </ul>
          <p>
            The second derivative, f″, is the slope of the slope. It is positive where f′ increases, so the tangent turns
            anticlockwise as you move right and the curve bends upward. Its zeros line up with the peaks and valleys of f′.
          </p>
          <p>
            Differentiating a measured curve, a hand-drawn line or real data, is delicate. A wiggle of height ε and width w
            has slope about ε/w, which is large even when ε is tiny. That is why the demo smooths your stroke first, and why
            the second derivative needs more smoothing still. Integration, the reverse operation, behaves the other way: it
            averages noise out.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Shape of a Graph"
          theme="blue"
          description={
            <p>
              f, f′ and f″ in three aligned panels. Shading shows where f rises or falls and which way it bends. Drag the
              cursor across and read the story of the curve from the two signs.
            </p>
          }
        />
        <ShapeOfAGraph />
        <DeepDive title="First and Second Derivative Tests" accentColor="blue">
          <p>
            A <em>critical point</em> is where f′(c) = 0 or f′(c) does not exist. Local maxima and minima of a
            differentiable function can only occur at critical points (Fermat’s theorem), but not every critical point is
            one: x³ is flat at 0 and keeps rising.
          </p>
          <p>
            <strong>First-derivative test.</strong> If f′ changes from positive to negative at c, f has a local maximum;
            from negative to positive, a local minimum; if f′ keeps its sign, neither.
          </p>
          <p>
            <strong>Second-derivative test.</strong> If f′(c) = 0 and f″(c) &lt; 0, the graph is bending down at a flat
            point, so c is a local maximum; if f″(c) &gt; 0, a local minimum. If f″(c) = 0 the test says nothing: x⁴, −x⁴ and
            x³ all have f′(0) = f″(0) = 0 and give a minimum, a maximum and neither.
          </p>
          <p>
            An <em>inflection point</em> is where the concavity changes, which for a twice-differentiable function means f″
            changes sign. f″ = 0 alone is not enough: x⁴ has f″(0) = 0 but is concave up on both sides.
          </p>
          <p>
            Together the two signs give four shapes: rising and bending up (growth accelerating), rising and bending down
            (growth slowing), falling and bending up (decline easing), falling and bending down (decline accelerating). News
            reports that “the rate of increase is slowing” are describing the second of these: f′ &gt; 0 and f″ &lt; 0.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The derivative f′ gives the slope of the tangent at every x, so it is itself a function.</li>
          <li>f′ fails to exist at corners, cusps and vertical tangents, even where f is continuous.</li>
          <li>f rises where f′ &gt; 0 and falls where f′ &lt; 0; peaks and valleys sit over zeros of f′.</li>
          <li>f″ measures bending: concave up where f″ &gt; 0, concave down where f″ &lt; 0, with inflection points between.</li>
        </ul>
      </SummaryCard>
    </DifferentialCalculusPageLayout>
  );
}
