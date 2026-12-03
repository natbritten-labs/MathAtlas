import React from 'react';
import type { Metadata } from 'next';
import { DifferentialCalculusPageLayout } from '@/components/Calculus/Differential/DifferentialCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FoldTheBox } from '@/components/Calculus/Differential/Optimization/FoldTheBox';
import { Lifeguard } from '@/components/Calculus/Differential/Optimization/Lifeguard';
import { MeanValueTheorem } from '@/components/Calculus/Differential/Optimization/MeanValueTheorem';

export const metadata: Metadata = {
  title: 'Optimization and the Mean Value Theorem | Differential Calculus | MathAtlas',
  description:
    'The biggest box from a sheet of card, the fastest route to a swimmer, and the theorem that catches speeding drivers: at a smooth maximum or minimum the derivative is zero, and every average rate is achieved somewhere.',
};

export default function OptimizationPage() {
  return (
    <DifferentialCalculusPageLayout slug="optimization">
      <PageHeader title="Optimization and the Mean Value Theorem" theme="blue">
        <p>
          At the top of a smooth hill the ground is level. That one observation, f′(x) = 0 at an interior maximum or
          minimum, turns “what is the best?” into an equation you can solve. Fold the biggest box, find the quickest way
          to a swimmer in trouble, then meet the theorem that guarantees an average speed was, at some instant, an
          actual speed.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Fold the Best Box"
          theme="blue"
          description={
            <p>
              Cut a square from each corner of a sheet and fold up the sides. Scrub the cut and watch the volume rise and
              fall on the graph, then press find the best box to send the cut to the exact maximum.
            </p>
          }
        />
        <FoldTheBox />
        <DeepDive title="Setting Up and Solving an Optimization Problem" accentColor="blue">
          <p>
            With squares of side x removed from a W × H sheet, the box has base (W − 2x) × (H − 2x) and height x, so
          </p>
          <p className="font-mono text-sm">V(x) = x(W − 2x)(H − 2x),   0 ≤ x ≤ min(W, H)/2.</p>
          <p>
            V is zero at both ends of that interval, so its maximum is inside, where the tangent is level. Expanding,
            V(x) = 4x³ − 2(W + H)x² + WHx and
          </p>
          <p className="font-mono text-sm">V′(x) = 12x² − 4(W + H)x + WH = 0   ⇒   x* = [(W + H) − √(W² − WH + H²)] / 6.</p>
          <p>
            The other root lies beyond min(W, H)/2, outside the sheet. For a square of side s the formula gives x* = s/6
            and a largest volume of 2s³/27. A check with the second derivative, V″(x*) = 24x* − 4(W + H) &lt; 0, confirms
            a maximum.
          </p>
          <p>
            The pattern is always the same. Write the quantity to optimise as a function of one variable, using the
            constraints to eliminate the others; find where its derivative is zero or undefined; then compare those
            critical points with the endpoints. The extreme value theorem promises that a continuous function on a
            closed interval has a largest and a smallest value, so one of these candidates must win.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Lifeguard’s Dilemma"
          theme="blue"
          description={
            <p>
              Running is faster than swimming, so the straight line is not the quickest route. Drag the lifeguard, the
              swimmer and the entry point, change the two speeds, and race the routes against each other.
            </p>
          }
        />
        <Lifeguard />
        <DeepDive title="Snell’s Law from T′(x) = 0" accentColor="blue">
          <p>
            Put the shoreline on the x-axis, the lifeguard at (g₁, −g₂) on the sand and the swimmer at (s₁, s₂) in the
            water. Entering at (x, 0) takes
          </p>
          <p className="font-mono text-sm">T(x) = √((x − g₁)² + g₂²) / v₁ + √((s₁ − x)² + s₂²) / v₂.</p>
          <p>
            Differentiating, each term gives a cosine of the path’s angle with the shore, which is the sine of its angle
            with the normal:
          </p>
          <p className="font-mono text-sm">T′(x) = sin θ₁ / v₁ − sin θ₂ / v₂ = 0   ⇔   sin θ₁ / v₁ = sin θ₂ / v₂.</p>
          <p>
            T is a sum of two convex functions, so this critical point is the one and only minimum. The equation is
            exactly the law of refraction for light passing from one medium to another, with v₁ and v₂ the speeds of
            light in each. Ibn Sahl described the law around 984; Willebrord Snellius found it again in 1621, and in 1662
            Pierre de Fermat derived it from his principle that light takes the path of least time, the lifeguard’s
            principle.
          </p>
          <p>
            In 2003 Timothy Pennings published “Do Dogs Know Calculus?” in The College Mathematics Journal. He threw a
            ball into Lake Michigan from the beach, timed his Welsh Corgi, Elvis, running and swimming, and found that the
            points where Elvis plunged in were remarkably close to the optimal entry points. Elvis, of course, was not
            differentiating anything; the calculus describes the behaviour, not the dog’s reasoning.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Mean Value Theorem"
          theme="blue"
          description={
            <p>
              Drag the endpoints a and b. The secant’s slope is the average rate of change, and every point c where the
              tangent runs parallel to it is found and marked. Try levelling the ends, and try the |x| preset, where the
              promise breaks.
            </p>
          }
        />
        <MeanValueTheorem />
        <DeepDive title="Average Rates Are Achieved" accentColor="blue">
          <p>
            <strong>Mean value theorem.</strong> If f is continuous on [a, b] and differentiable on (a, b), then for at
            least one c strictly between a and b,
          </p>
          <p className="font-mono text-sm">f′(c) = (f(b) − f(a)) / (b − a).</p>
          <p>
            <strong>Rolle’s theorem</strong> is the special case f(a) = f(b): somewhere in between, f′(c) = 0. Its proof
            is short. A continuous f on [a, b] attains a maximum and a minimum; if both are at the endpoints, f is
            constant and any c works; otherwise one of them is inside, where the tangent is level. The general theorem
            follows by applying Rolle to f minus its secant line, g(x) = f(x) − [f(a) + m(x − a)], which has g(a) = g(b) = 0.
          </p>
          <p>
            Both hypotheses matter. For |x| on [−1, 2] the average slope is 1/3, but the derivative is −1 or +1 and
            never anything in between: the corner at 0 lets f′ jump over the value it needed. √x on [0, 4] shows the
            other side of the fine print: its derivative is infinite at 0, but only differentiability on the open
            interval is required, and c = 1 does the job.
          </p>
          <p>
            The theorem is the bridge from local to global facts. It is why f′ = 0 everywhere forces f to be constant,
            why f′ &gt; 0 makes f increasing, and why two antiderivatives of the same function differ by a constant.
            Average-speed enforcement relies on it too: if a car covers 30 km between two cameras in 15 minutes, its
            average speed is 120 km/h, so at some moment the speedometer read exactly 120. Michel Rolle published his
            theorem for polynomials in 1691; the general statement is usually credited to Lagrange, and Cauchy gave it
            a rigorous proof in the 1820s.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>At an interior maximum or minimum of a differentiable function, f′(x) = 0: optimisation becomes equation solving.</li>
          <li>Compare the critical points with the endpoints; a continuous function on a closed interval always has a best value.</li>
          <li>Minimising travel time across two media gives sin θ₁ / v₁ = sin θ₂ / v₂, Snell’s law of refraction.</li>
          <li>The mean value theorem: a smooth function’s average rate of change over [a, b] equals its instantaneous rate somewhere inside.</li>
        </ul>
      </SummaryCard>
    </DifferentialCalculusPageLayout>
  );
}
