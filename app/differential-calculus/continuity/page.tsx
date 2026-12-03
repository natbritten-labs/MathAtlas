import React from 'react';
import type { Metadata } from 'next';
import { DifferentialCalculusPageLayout } from '@/components/Calculus/Differential/DifferentialCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BisectionHunt } from '@/components/Calculus/Differential/Continuity/BisectionHunt';
import { WobblyTable } from '@/components/Calculus/Differential/Continuity/WobblyTable';
import { LimitsAtInfinity } from '@/components/Calculus/Differential/Continuity/LimitsAtInfinity';

export const metadata: Metadata = {
  title: 'Continuity | Differential Calculus | MathAtlas',
  description:
    'Functions you can draw without lifting the pen: the intermediate value theorem as a root-hunting algorithm, the wobbly table you can always fix by turning it, and what functions do as x runs off to infinity.',
};

export default function ContinuityPage() {
  return (
    <DifferentialCalculusPageLayout slug="continuity">
      <PageHeader title="Continuity" theme="blue">
        <p>
          A continuous function has no jumps, holes or blow-ups: its value at each point is exactly what the nearby
          values are heading for. That modest promise has surprising consequences, from finding roots to steadying a
          café table.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Hunting a Root by Bisection"
          theme="blue"
          description={
            <p>
              Drag a and b so that f has opposite signs at the ends, then step. Each step halves the bracket that must
              contain a root. Try 1/x to see what goes wrong without continuity.
            </p>
          }
        />
        <BisectionHunt />
        <DeepDive title="The Intermediate Value Theorem" accentColor="blue">
          <p>
            f is continuous at a when lim<sub>x → a</sub> f(x) = f(a): the limit exists, f(a) exists, and they agree. The
            intermediate value theorem says that if f is continuous on [a, b] and N lies between f(a) and f(b), then
            f(c) = N for some c in [a, b]. With N = 0: a continuous function that changes sign has a root.
          </p>
          <p>
            Bisection turns the theorem into a proof and an algorithm at once. If f(m) at the midpoint is not zero, it
            has the opposite sign to f at one end, so one half still brackets a sign change. The nested brackets shrink
            to a single point c; continuity forces f(c) to be the limit of values of both signs, so f(c) = 0. That last
            step needs the completeness of the real numbers: over the rationals, x² − 2 changes sign on [1, 2] with no
            root at all.
          </p>
          <p>
            After n steps the bracket has width (b − a)/2ⁿ. Since log₁₀ 2 ≈ 0.301, every step gains about 0.3 decimal
            digits, slow but certain. Bolzano proved the theorem in 1817 in an attempt to put analysis on purely
            arithmetic foundations, without appeals to geometric intuition.
          </p>
          <p>
            The theorem promises nothing when the signs agree: x² − 2 on [−2, 2] has two roots, x² + 2 none. And it
            needs continuity: 1/x is negative at −1 and positive at 1 but never zero, because it crosses from −∞ to
            +∞ instead of through 0.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Wobbly Table"
          theme="blue"
          description={
            <p>
              A square table on uneven ground rocks on three feet. Turn it and watch the gap under the fourth foot
              change sign, or let bisection find an angle where all four touch.
            </p>
          }
        />
        <WobblyTable />
        <DeepDive title="Turning a Table Into a Theorem" accentColor="blue">
          <p>
            Let g(θ) be the gap under foot 0 when the table, turned by θ, rests on the other three. Turning by 90°
            moves every foot to its neighbour’s position, and for a square table that turns the gap into its negative:
            g(θ + 90°) = −g(θ). If g(0) is positive then g(90°) is negative, and since g changes continuously, the
            intermediate value theorem gives an angle in between with g = 0, where all four feet touch.
          </p>
          <p>
            The argument is old mathematical folklore. Making it rigorous is subtler than the picture suggests. A real table tilts, its feet move sideways as it does, the
            ground might be too steep, and resting on three feet need not pick out a unique position. Bill Baritompa,
            Rainer Löwen, Burkard Polster and Marty Ross proved a careful version in “Mathematical table-turning
            revisited” (2007): if the ground never slopes by more than about 35°, a square table can be turned through
            less than 90° to rest on all four feet. The demo uses the simplified model described under it.
          </p>
          <p>
            One caveat from the real world: the theorem promises a table that stands firm, not one that is level. On a
            slope all four feet can touch while the top tilts.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Zooming Out to Infinity"
          theme="blue"
          description={
            <p>
              Widen the window up to a million units. Asymptotes appear, near-field detail vanishes, and in the race
              below every exponential eventually beats every power.
            </p>
          }
        />
        <LimitsAtInfinity />
        <DeepDive title="Limits at Infinity and Who Wins" accentColor="blue">
          <p>
            lim<sub>x → ∞</sub> f(x) = L means f(x) can be made as close to L as we like by taking x large enough: for every
            ε &gt; 0 there is an M with |f(x) − L| &lt; ε whenever x &gt; M. The line y = L is then a horizontal
            asymptote.
          </p>
          <p>
            For a ratio of polynomials, divide top and bottom by the highest power of x in the denominator. Every term
            with a lower power tends to 0, leaving the ratio of the leading terms. Equal degrees give the horizontal
            asymptote y = (leading coefficient ratio); a lower top degree gives y = 0; a top degree one higher gives a
            slant asymptote, found by long division; higher still and f grows without bound.
          </p>
          <p>
            Beyond polynomials there is a strict ranking of growth as x → ∞: ln x ≪ xᵖ ≪ eˣ for every p &gt; 0. So
            xⁿ/eˣ → 0 for every n, and ln x/xᵖ → 0 for every p &gt; 0, but the ranking can take a long time to show.
            eˣ/x¹⁰ falls to about 2 × 10⁻⁶ at x = 10 before the exponential takes over near x = 35.8, and x⁰·¹ only
            overtakes ln x near 3.4 × 10¹⁵. The two crossover points are related: both come from solving t = e<sup>t/10</sup>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>f is continuous at a when the limit of f at a exists and equals f(a).</li>
          <li>A continuous function that changes sign on [a, b] has a root there, and bisection finds it, 0.3 digits per step.</li>
          <li>A square table on continuous ground can always be turned until all four feet touch.</li>
          <li>At infinity leading terms decide rational functions, and ln x ≪ xᵖ ≪ eˣ, eventually.</li>
        </ul>
      </SummaryCard>
    </DifferentialCalculusPageLayout>
  );
}
