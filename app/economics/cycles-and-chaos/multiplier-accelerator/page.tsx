import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ParameterPlane } from '@/components/Economics/CyclesAndChaos/MultiplierAccelerator/ParameterPlane';
import { RootsCircle } from '@/components/Economics/CyclesAndChaos/MultiplierAccelerator/RootsCircle';
import { SpendingRounds } from '@/components/Economics/CyclesAndChaos/MultiplierAccelerator/SpendingRounds';

export const metadata: Metadata = {
  title: 'The Multiplier and the Accelerator | Cycles and Chaos | Economics Atlas',
  description:
    'Samuelson’s 1939 multiplier–accelerator model: drag a point across the parameter plane to make income settle, cycle, or explode, see the characteristic roots cross the unit circle, and watch a cycle being built from consumption and investment.',
};

export default function MultiplierAcceleratorPage() {
  return (
    <EconomicsPageLayout moduleId="cycles-and-chaos" slug="multiplier-accelerator">
      <PageHeader title="The Multiplier and the Accelerator" theme="fuchsia">
        <p>
          Two simple habits, put together, can make an economy swing. Households spend a share of last year’s income: that is
          the multiplier, because one person’s spending is another’s income. Firms invest when sales are growing, to add
          capacity: that is the accelerator. Rising spending lifts investment, investment lifts income, and income lifts
          spending, until growth slows, investment collapses and the process runs in reverse. In 1939 a young Paul Samuelson
          showed that two numbers decide whether the result is a smooth approach, a dying cycle, or a runaway.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Samuelson’s Map"
          theme="fuchsia"
          description={
            <p>
              The map is the plane of the accelerator (across) and the share of income consumed (up), coloured by how the
              economy behaves. Drag the point from region to region and watch income on the right respond to a doubling of
              government spending. Then try Samuelson’s own four examples.
            </p>
          }
        />
        <ParameterPlane />
        <DeepDive title="Hansen’s Suggestion" accentColor="fuchsia">
          <p>
            The two ideas were already familiar. The accelerator, the observation that investment depends on the change in
            demand rather than its level, goes back to J. M. Clark in 1917. The multiplier came from Richard Kahn in 1931 and
            became central to Keynes’s <em>General Theory</em> in 1936. Alvin Hansen, Samuelson’s teacher at Harvard, had
            combined them in numerical examples and found that income could oscillate. He asked his student to look into it.
          </p>
          <p>
            Samuelson’s four-page paper, “Interactions between the Multiplier Analysis and the Principle of Acceleration,”
            appeared in the Review of Economic Statistics in 1939. He wrote income as a second-order difference equation,
            <em> Yₜ = G + c(1 + v)·Yₜ₋₁ − cv·Yₜ₋₂</em>, and showed that its behaviour depends only on the propensity to consume
            c and the accelerator v. The two curves on the map are where the character of the solution changes: below{' '}
            <em>c = 4v/(1 + v)²</em> income oscillates, and above <em>cv = 1</em> deviations grow.
          </p>
          <p>
            His first table started from rest with government spending of 1 a period, a propensity to consume of one half and
            an accelerator of 1. Income runs 1, 2, 2.5, 2.5, 2.25, 2, 1.875, 1.875… overshooting its resting level of 2 and
            coming back in waves eight periods long. The numbers here are illustrative, as his were.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Roots and the Unit Circle"
          theme="fuchsia"
          description={
            <p>
              Everything about the path is written in two numbers, the roots of the characteristic equation. Slide the
              accelerator up from zero and watch the two real roots slide together, collide, and split into a pair that swings
              out across the dashed circle. Keep an eye on the chart as they cross.
            </p>
          }
        />
        <RootsCircle />
        <DeepDive title="Why Two Roots Decide Everything" accentColor="fuchsia">
          <p>
            Write the deviation from the resting level as <em>xₜ = Yₜ − Y*</em>. Then <em>xₜ = c(1 + v)·xₜ₋₁ − cv·xₜ₋₂</em>,
            and trying <em>xₜ = λᵗ</em> gives <em>λ² − c(1 + v)λ + cv = 0</em>. Every path is a mix of the two solutions{' '}
            <em>λ₁ᵗ</em> and <em>λ₂ᵗ</em>. A real root between 0 and 1 is a steady decay; a root above 1 is steady growth.
          </p>
          <p>
            Complex roots come in a pair <em>r·e<sup>±iθ</sup></em>, and their mix is <em>rᵗ·cos(θt + φ)</em>: a wave that turns by θ
            each period and is scaled by r. If r is below 1 the wave dies; above 1 it grows. Since the product of the roots is
            cv, the pair has <em>r = √(cv)</em>, which is why the boundary between damped and explosive cycles is the curve
            cv = 1.
          </p>
          <p>
            The same mathematics governs a mass on a spring, an electrical circuit and the eigenvalues of a matrix, which is
            why the economist’s cycle and the engineer’s oscillator share a vocabulary. See also:{' '}
            <Link href="/diff-equations/second-order" className="text-module hover:underline">Second-Order Equations</Link> for the
            continuous version, and <Link href="/linear-algebra" className="text-module hover:underline">Linear Algebra</Link> for
            eigenvalues.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Building the Cycle"
          theme="fuchsia"
          description={
            <p>
              Watch income being assembled period by period from government spending, consumption and investment. Look for the
              moment consumption stops growing: investment turns negative and drags income down. Then compare a lasting rise
              in spending with a one-off burst.
            </p>
          }
        />
        <SpendingRounds />
        <DeepDive title="Can This Explain Real Business Cycles?" accentColor="fuchsia">
          <p>
            The model has an awkward feature. In the damped region cycles fade away; in the explosive region they grow without
            limit. Neither looks like history, where booms and slumps recur at irregular intervals and stay roughly the same
            size. Two repairs became famous.
          </p>
          <p>
            Ragnar Frisch argued in 1933 that the economy is like a rocking horse: a damped system kept moving by a stream of
            random shocks. Damped cycles plus noise produce irregular, persistent fluctuations. John Hicks, in 1950, took the
            opposite route: start in the explosive region but add a ceiling (output cannot exceed full employment) and a floor
            (firms cannot disinvest faster than their machines wear out). The economy then bounces between the two, a cycle
            that sustains itself.
          </p>
          <p>
            Modern macroeconomics models investment very differently, with expectations, interest rates and adjustment costs,
            but the core intuition of the accelerator survives: investment is far more volatile than consumption, because it
            responds to the change in demand rather than its level. See also:{' '}
            <Link href="/economics/cycles-and-chaos/goodwin-cycle" className="text-module hover:underline">The Goodwin Cycle</Link>,
            where the cycle neither fades nor explodes.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Combining the multiplier with the accelerator gives a second-order difference equation for income.</li>
          <li>Its two characteristic roots decide everything: real or complex, inside or outside the unit circle.</li>
          <li>The (accelerator, propensity to consume) plane splits into smooth, damped-cycle, explosive-cycle and runaway regions.</li>
          <li>Cycles turn when consumption stops growing, because investment depends on the change in demand, not its level.</li>
          <li>Persistent real-world cycles need extra ingredients: random shocks (Frisch) or ceilings and floors (Hicks).</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
