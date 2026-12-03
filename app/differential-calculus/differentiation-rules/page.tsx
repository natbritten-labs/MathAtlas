import React from 'react';
import type { Metadata } from 'next';
import { DifferentialCalculusPageLayout } from '@/components/Calculus/Differential/DifferentialCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProductRuleArea } from '@/components/Calculus/Differential/Rules/ProductRuleArea';
import { ChainRuleMachines } from '@/components/Calculus/Differential/Rules/ChainRuleMachines';
import { WhyE } from '@/components/Calculus/Differential/Rules/WhyE';
import { DerivativeMachine } from '@/components/Calculus/Differential/Rules/DerivativeMachine';

export const metadata: Metadata = {
  title: 'Differentiation Rules | Differential Calculus | MathAtlas',
  description:
    'Why the product rule has two terms and the chain rule multiplies: growing rectangles, linked number lines, the number e, and a machine that differentiates anything you type and shows its working.',
};

export default function DifferentiationRulesPage() {
  return (
    <DifferentialCalculusPageLayout slug="differentiation-rules">
      <PageHeader title="Differentiation Rules" theme="blue">
        <p>
          Nobody differentiates from the limit definition every time. A handful of rules, for sums, products,
          quotients and compositions, plus a short table of basic functions, are enough to differentiate any formula
          built from them. Each rule has a picture behind it, and once you have seen the picture the formula is hard to
          forget.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Product Rule as Area"
          theme="blue"
          description={
            <p>
              A rectangle with sides f(x) and g(x) has area f(x)g(x). Nudge x and it grows by two strips and a small
              corner. Press shrink and watch the corner vanish from the limit, leaving exactly two terms.
            </p>
          }
        />
        <ProductRuleArea />
        <DeepDive title="Products and Quotients" accentColor="blue">
          <p>Write Δf = f(x + Δx) − f(x) and Δg likewise. Then, exactly,</p>
          <p className="font-mono text-sm">Δ(fg) = (f + Δf)(g + Δg) − fg = g·Δf + f·Δg + Δf·Δg.</p>
          <p>
            Divide by Δx. The first two terms tend to g·f′ and f·g′. The last is (Δf/Δx)·Δg, a bounded quantity times
            something going to zero, so it disappears:
          </p>
          <p className="font-mono text-sm">(fg)′ = f′g + fg′.</p>
          <p>
            Leibniz wrote the rule as d(xy) = x dy + y dx in his notes of 1675, after first guessing, wrongly, that
            d(xy) might be dx·dy. The rectangle shows why the guess fails: dx·dy is the corner, the one piece that does
            not matter.
          </p>
          <p>
            <strong>Quotient rule.</strong> If q = f/g then f = qg, so f′ = q′g + qg′ by the product rule. Solving for q′
            gives
          </p>
          <p className="font-mono text-sm">(f/g)′ = (f′g − fg′)/g²,</p>
          <p>
            valid wherever g ≠ 0. The minus sign is the only part people misremember; a quick check with f = 1, g = x must
            give (1/x)′ = −1/x².
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Chain Rule: Machines in a Row"
          theme="blue"
          description={
            <p>
              Three number lines carry x, then u = g(x), then y = f(u). Drag x and watch a small interval get stretched
              by each machine in turn. Shrink the interval and the two stretch factors multiply to the total.
            </p>
          }
        />
        <ChainRuleMachines />
        <DeepDive title="Why Stretches Multiply" accentColor="blue">
          <p>
            Near a point, a differentiable function acts like multiplication by its derivative: g sends a short interval of
            length Δx to one of length about g′(x)·Δx. Feed that into f, which stretches by f′(u) near u = g(x), and the
            total is
          </p>
          <p className="font-mono text-sm">(f ∘ g)′(x) = f′(g(x)) · g′(x).</p>
          <p>
            In Leibniz’s notation it reads dy/dx = dy/du · du/dx, which looks like cancelling fractions. It is not quite
            that, since dy, du and dx are not numbers, but the notation was designed so that this kind of manipulation
            gives the right answer.
          </p>
          <p>
            The naive proof writes Δy/Δx = (Δy/Δu)(Δu/Δx) and lets Δx → 0. It has a gap: Δu can be exactly zero for
            small Δx (try g(x) = x² sin(1/x) near 0), and then the first factor is undefined. The standard repair defines
            the first factor to be f′(u) whenever Δu = 0; the product still equals Δy/Δx, and the limit goes through.
          </p>
          <p>
            Worked example: for sin(x²), the inside is u = x² with u′ = 2x and the outside is sin u with derivative cos u,
            so the derivative is cos(x²)·2x. Where g′(x) &lt; 0 the fibres in the demo cross, because g reverses the
            interval, and the stretch factor is negative.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why e?"
          theme="blue"
          description={
            <p>
              The slope of aˣ, measured numerically, is plotted with it in pink. Slide the base and notice the ratio of
              slope to height is the same at every x. Then let bisection find the one base where the two curves coincide.
            </p>
          }
        />
        <WhyE />
        <DeepDive title="The Function That Is Its Own Derivative" accentColor="blue">
          <p>For any base a &gt; 0, the difference quotient factors:</p>
          <p className="font-mono text-sm">(aˣ⁺ʰ − aˣ)/h = aˣ · (aʰ − 1)/h.</p>
          <p>
            The second factor does not depend on x. Its limit as h → 0 is the slope of aˣ at x = 0, a constant k(a), so
            (aˣ)′ = k(a)·aˣ: every exponential is proportional to its own derivative. The table under the demo shows
            (aʰ − 1)/h settling as h shrinks.
          </p>
          <p>
            k(2) ≈ 0.693 and k(3) ≈ 1.099, so somewhere between 2 and 3 there is a base with k = 1. That base is called e,
            and k(a) turns out to be ln a, the logarithm to base e. So
          </p>
          <p className="font-mono text-sm">(eˣ)′ = eˣ,   (aˣ)′ = aˣ ln a,   (ln x)′ = 1/x.</p>
          <p>
            The last follows by differentiating e<sup>ln x</sup> = x with the chain rule: e<sup>ln x</sup>·(ln x)′ = 1, so (ln x)′ = 1/x.
          </p>
          <p>
            The number itself first surfaced in 1683, when Jacob Bernoulli studied compound interest and the limit of
            (1 + 1/n)ⁿ. Euler named it e, proved many of its properties, and computed it to 23 decimal places: 2.71828
            18284 59045 23536 028.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Derivative Machine"
          theme="blue"
          description={
            <p>
              Type any formula, or pick a preset, and the machine differentiates it while showing every rule it uses as
              a tree. Each line hands smaller derivatives to the lines beneath it. Collapse a branch to see the shape of
              the whole calculation.
            </p>
          }
        />
        <DerivativeMachine />
        <DeepDive title="Every Formula, Rule by Rule" accentColor="blue">
          <p>
            Any formula built from numbers, x, the four operations, powers and the standard functions is a tree: the last
            operation performed sits at the root. Differentiation walks that tree from the top. A sum calls the sum rule
            and differentiates both branches; a product calls the product rule; a function applied to something other
            than x calls the chain rule and differentiates the inside. The recursion ends at constants and at x itself.
          </p>
          <p>The table at the leaves is short:</p>
          <ul className="list-disc space-y-1 pl-5 font-mono text-sm">
            <li>(xⁿ)′ = n xⁿ⁻¹ (any real n)</li>
            <li>(sin x)′ = cos x, (cos x)′ = −sin x, (tan x)′ = sec² x</li>
            <li>(eˣ)′ = eˣ, (ln x)′ = 1/x</li>
            <li>(arctan x)′ = 1/(1 + x²), (arcsin x)′ = 1/√(1 − x²)</li>
          </ul>
          <p>
            Something like xˣ needs one more trick, since neither the power rule (fixed exponent) nor the exponential rule
            (fixed base) applies. Write xˣ = e<sup>x ln x</sup>; the chain rule and the product rule then give (xˣ)′ = xˣ(ln x + 1).
            This is <em>logarithmic differentiation</em>.
          </p>
          <p>
            The consequence is striking: differentiation is entirely mechanical. Every computer algebra system does it
            this way, and so does automatic differentiation, the technique that computes gradients when neural networks
            are trained. Integration, the reverse problem, has no such guarantee: some simple formulas, like e<sup>−x²</sup>, have
            antiderivatives that cannot be written with these functions at all.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Product rule (fg)′ = f′g + fg′: two strips of a growing rectangle, while the tiny corner vanishes in the limit.</li>
          <li>Chain rule (f ∘ g)′ = f′(g(x))·g′(x): composed functions stretch by the product of their local stretches.</li>
          <li>Every exponential is proportional to its own derivative, (aˣ)′ = aˣ ln a, and e is the base where the constant is 1.</li>
          <li>With the sum, product, quotient and chain rules and a short table, any formula can be differentiated mechanically.</li>
        </ul>
      </SummaryCard>
    </DifferentialCalculusPageLayout>
  );
}
