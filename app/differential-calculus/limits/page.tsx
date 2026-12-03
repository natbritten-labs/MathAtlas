import React from 'react';
import type { Metadata } from 'next';
import { DifferentialCalculusPageLayout } from '@/components/Calculus/Differential/DifferentialCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LimitApproach } from '@/components/Calculus/Differential/Limits/LimitApproach';
import { EpsilonDelta } from '@/components/Calculus/Differential/Limits/EpsilonDelta';
import { SqueezeTheorem } from '@/components/Calculus/Differential/Limits/SqueezeTheorem';

export const metadata: Metadata = {
  title: 'Limits | Differential Calculus | MathAtlas',
  description:
    'What a function is heading towards, whether or not it gets there: holes, jumps, blow-ups and wild oscillation, the ε–δ definition as an interactive construction, and the squeeze theorem behind sin θ/θ → 1.',
};

export default function LimitsPage() {
  return (
    <DifferentialCalculusPageLayout slug="limits">
      <PageHeader title="Limits" theme="blue">
        <p>
          A limit asks where a function is heading as x closes in on a point, not what happens when it arrives. The
          function might be undefined there, or defined as something else entirely. The limit does not care: it only
          watches the approach.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Approaching From Both Sides"
          theme="blue"
          description={
            <p>
              Pick an example and watch the two beads close in on x = a from the left and the right. Do their heights
              settle on the same number?
            </p>
          }
        />
        <LimitApproach />
        <DeepDive title="One-Sided Limits and the Ways a Limit Can Fail" accentColor="blue">
          <p>
            We write lim<sub>x → a⁻</sub> f(x) = L for the left-hand limit, when f(x) gets as close as we like to L for all x
            slightly less than a, and lim<sub>x → a⁺</sub> for the right-hand limit. The two-sided limit lim<sub>x → a</sub> f(x) exists
            exactly when both one-sided limits exist and agree.
          </p>
          <p>The gallery shows the standard ways this can go wrong, or right despite appearances:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>A hole: f(a) is undefined or wrong, but the limit is perfectly good. (x² − 1)/(x − 1) = x + 1 for x ≠ 1.</li>
            <li>A jump: both one-sided limits exist but differ, as for the floor function at any whole number.</li>
            <li>A blow-up: f(x) grows without bound. Writing lim 1/x² = ∞ records how the limit fails to exist.</li>
            <li>Oscillation: sin(1/x) takes every value between −1 and 1 in every interval around 0.</li>
          </ul>
          <p>
            The beads only provide evidence. Numerical approach can be fooled: a function could behave perfectly at
            every point a computer tries and still misbehave in between. Deciding a limit for certain takes algebra,
            inequalities, or the ε–δ definition of the next demo.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The ε–δ Construction"
          theme="blue"
          description={
            <p>
              Set a tolerance ε around the claimed limit L. The demo finds how close to a you must stay, δ, to keep the
              graph inside the band. Shrink ε and see whether a δ keeps answering.
            </p>
          }
        />
        <EpsilonDelta />
        <DeepDive title="The Precise Definition" accentColor="blue">
          <p>
            lim<sub>x → a</sub> f(x) = L means: for every ε &gt; 0 there is a δ &gt; 0 such that 0 &lt; |x − a| &lt; δ implies
            |f(x) − L| &lt; ε.
          </p>
          <p>
            Read it as a challenge and response. Someone names a tolerance ε, however small; you must answer with a
            distance δ that guarantees f(x) is within ε of L whenever x is within δ of a. The condition 0 &lt; |x − a|
            leaves out x = a itself, which is why holes do not matter.
          </p>
          <p>
            For f(x) = x² at a = 1 the response can be written down. If |x − 1| &lt; δ ≤ 1 then |x + 1| &lt; 3, so
            |x² − 1| = |x − 1||x + 1| &lt; 3δ, and δ = min(1, ε/3) always works. The demo’s largest δ is bigger: exactly
            √(1 + ε) − 1, because the curve leaves the band first on the right, where it is steeper. To prove a limit
            you only need some δ, not the best one.
          </p>
          <p>
            To show a limit fails, find a single ε for which no δ works. At the jump any ε below ½ will do. Bolzano
            gave a definition of continuity in this spirit in 1817 and Cauchy used ε-style arguments in his 1821 Cours
            d’analyse, but the fully quantified ε–δ form is due to Weierstrass, who taught it in his Berlin
            lectures of the 1860s.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Squeeze"
          theme="blue"
          description={
            <p>
              Left: drag P to change the angle and compare the three areas. Right: zoom in on a function trapped between
              two others that meet at a point.
            </p>
          }
        />
        <SqueezeTheorem />
        <DeepDive title="The Squeeze Theorem and sin θ/θ" accentColor="blue">
          <p>
            If g(x) ≤ f(x) ≤ h(x) near a, and g and h both tend to L as x → a, then f tends to L as well. Within any
            tolerance ε of L, a δ that works for both g and h also works for f, because f is caught between them.
          </p>
          <p>
            For 0 &lt; θ &lt; π/2, the triangle OAP sits inside the sector OAP, which sits inside the triangle OAT. Their
            areas are ½ sin θ, ½ θ and ½ tan θ, so sin θ ≤ θ ≤ tan θ. Divide by sin θ and take reciprocals:
          </p>
          <p className="font-mono text-sm">cos θ ≤ sin θ/θ ≤ 1.</p>
          <p>
            Since cos θ → 1, the squeeze gives sin θ/θ → 1. Both sides of the inequality are even in θ, so the same holds
            for θ &lt; 0. This limit is what makes the derivative of sin x equal to cos x, and it is why calculus measures
            angles in radians.
          </p>
          <p>
            The same idea tames x² sin(1/x): whatever sin(1/x) does, it stays between −1 and 1, so the product stays
            between −x² and x², and both bounds go to 0.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>A limit describes the approach to a point, not the value at it; holes do not matter.</li>
          <li>The two-sided limit exists exactly when both one-sided limits exist and agree.</li>
          <li>lim f(x) = L means every tolerance ε around L can be met by some distance δ around a.</li>
          <li>A function trapped between two others with the same limit must share that limit.</li>
        </ul>
      </SummaryCard>
    </DifferentialCalculusPageLayout>
  );
}
