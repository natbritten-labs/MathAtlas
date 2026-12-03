import React from 'react';
import type { Metadata } from 'next';
import { IntegralCalculusPageLayout } from '@/components/Calculus/Integral/IntegralCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AntiderivativeFamily } from '@/components/Calculus/Integral/Techniques/AntiderivativeFamily';
import { SubstitutionWarp } from '@/components/Calculus/Integral/Techniques/SubstitutionWarp';
import { IntegrationByParts } from '@/components/Calculus/Integral/Techniques/IntegrationByParts';
import { PartialFractions } from '@/components/Calculus/Integral/Techniques/PartialFractions';

export const metadata: Metadata = {
  title: 'Techniques of Integration | Integral Calculus | MathAtlas',
  description:
    'Antiderivatives as a family of curves threading a slope field, u-substitution as a warp of the axis that preserves every strip’s area, integration by parts as two areas filling a rectangle, and partial fractions with the cover-up rule.',
};

export default function TechniquesOfIntegrationPage() {
  return (
    <IntegralCalculusPageLayout slug="techniques-of-integration">
      <PageHeader title="Techniques of Integration" theme="indigo">
        <p>
          Differentiation is a machine: feed in any formula and the rules grind out its derivative.
          Integration runs the machine backwards, and there is no reverse gear. Instead there is a
          toolkit of tricks, and each one is a rule of differentiation read from right to left. Seen as
          pictures, the tricks stop looking like tricks.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Family of Curves"
          theme="indigo"
          description={
            <p>
              The dashes show the slope f(x) that every antiderivative must have. Drag anywhere to pick the
              one curve through that point, or type your own f.
            </p>
          }
        />
        <AntiderivativeFamily />
        <DeepDive title="Antiderivatives and the Constant" accentColor="indigo">
          <p>
            F is an antiderivative of f when F′(x) = f(x). If F and G are both antiderivatives on an
            interval, then (F − G)′ = 0 there, and by the Mean Value Theorem a function with zero derivative
            on an interval is constant. So every antiderivative is F(x) + C, and the whole family is one
            curve slid up and down. That is why the slope field has the same slope all the way up each
            column: the slope depends on x alone.
          </p>
          <p>
            The Fundamental Theorem of Calculus says that for continuous f, F(x) = ∫ from x₀ to x of f(t) dt is one such
            antiderivative, the one that is zero at x₀. The lower panel shows exactly that: the shaded area
            from x₀ is the height the curve has climbed. The constant matters only on intervals. For 1/x the
            domain has two pieces, and ln|x| + C₁ for x &gt; 0 with ln|x| + C₂ for x &lt; 0 is also an
            antiderivative, with two independent constants.
          </p>
          <p>
            The integral always exists, but a formula for it need not. In the 1830s Joseph Liouville began a
            theory of integration in finite terms which shows that functions such as e<sup>−x²</sup> and sin(x)/x have
            no antiderivative built from the elementary functions. The demo does not care: type either one
            and the family is computed numerically.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Substitution Stretches the Axis"
          theme="indigo"
          description={
            <p>
              Hover over a strip to find its partner, then play the warp: the x-axis is bent into the u-axis
              and every strip keeps its area.
            </p>
          }
        />
        <SubstitutionWarp />
        <DeepDive title="The Chain Rule, Backwards" accentColor="indigo">
          <p>
            The chain rule says d/dx F(g(x)) = F′(g(x))·g′(x). Read backwards, with F′ = f, it says that
            F(g(x)) is an antiderivative of f(g(x))·g′(x), and so
          </p>
          <p className="font-mono text-sm">∫ₐᵇ f(g(x)) g′(x) dx = ∫ from g(a) to g(b) of f(u) du.</p>
          <p>
            The picture explains the factor g′(x). The strip [xᵢ, xᵢ₊₁] has width Δx; its image
            [g(xᵢ), g(xᵢ₊₁)] has width Δu ≈ g′(xᵢ)Δx. A strip of height f(uᵢ) on the u side has area
            f(uᵢ)Δu ≈ f(g(xᵢ))g′(xᵢ)Δx, which is exactly the strip on the x side. The two Riemann sums agree
            strip by strip, and so do their limits. Leibniz’s notation du = g′(x) dx records this bookkeeping so
            well that substitution feels like algebra.
          </p>
          <p>
            When g decreases the u-interval runs backwards, from g(a) down to g(b), and the orientation of the
            integral takes care of the sign. In practice the art is spotting a g whose derivative is sitting
            in the integrand already: 2x beside x², cos x beside sin x, eˣ beside e²ˣ = (eˣ)².
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two Areas, One Rectangle"
          theme="indigo"
          description={
            <p>
              The curve plots v against u. Drag its endpoints and watch the indigo and green areas always add
              up to the difference of two rectangles.
            </p>
          }
        />
        <IntegrationByParts />
        <DeepDive title="The Product Rule, Backwards" accentColor="indigo">
          <p>
            The product rule (uv)′ = u′v + uv′, integrated from a to b, gives uv|ₐᵇ = ∫v du + ∫u dv, or
          </p>
          <p className="font-mono text-sm">∫ u dv = uv|ₐᵇ − ∫ v du.</p>
          <p>
            In the picture, uv at the end is the big rectangle, uv at the start is the small one, and the
            curve divides what lies between them into the area beside the v-axis (∫u dv) and the area above
            the u-axis (∫v du). The method pays off when ∫v du is easier than ∫u dv: differentiating ln x or
            arctan x turns them into algebraic functions, while integrating eˣ or sin x costs nothing.
          </p>
          <p>
            That is the logic of the LIATE rule of thumb, popularised by a 1983 note of Herbert Kasube in the
            American Mathematical Monthly: choose u as the factor that comes first among Logarithmic, Inverse
            trigonometric, Algebraic, Trigonometric, Exponential. It is a heuristic, not a law. For ∫eˣ sin x
            dx, two rounds of parts bring back the original integral, and solving for it as an unknown finishes
            the job.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Partial Fractions"
          theme="indigo"
          description={
            <p>
              Drag the roots of the denominator and change the numerator. The dashed simple pieces always add
              up to the blue curve; slide two roots together to make a double root.
            </p>
          }
        />
        <PartialFractions />
        <DeepDive title="Breaking a Fraction Apart" accentColor="indigo">
          <p>
            A rational function P(x)/Q(x) is proper when deg P &lt; deg Q; otherwise long division first
            splits off a polynomial. Over the real numbers Q factors into linear factors and irreducible
            quadratics, and the proper fraction is a sum of one simple piece for each: A/(x − r) for a simple
            root, A/(x − r) + B/(x − r)² for a double root, and (Bx + C)/(x² + px + q) for an irreducible
            quadratic. The decomposition exists and is unique.
          </p>
          <p>
            For a simple root r the coefficient is quick to find. Multiply both sides by (x − r) and let x → r:
            every other piece vanishes, leaving A = P(r)/∏(r − rⱼ) over the other roots, the cover-up rule.
            Since that product is Q′(r), A = P(r)/Q′(r). Then each piece integrates at sight: A ln|x − r|,
            −B/(x − r), and an arctangent for the quadratics. So every rational function has an elementary
            antiderivative, once the denominator is factored.
          </p>
          <p>
            Watch the coefficients as two roots approach each other: they grow large with opposite signs,
            their curves nearly cancelling, until at the moment the roots meet the pair is replaced by the
            double-root form. Johann Bernoulli and Leibniz both worked out the method for integrating rational
            functions around 1702.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>The antiderivatives of f form a family F(x) + C, vertical shifts of one curve, on each interval of the domain.</li>
          <li>Substitution is the chain rule backwards: stretching each strip by g′(x) turns ∫f(g(x))g′(x) dx into ∫f(u) du.</li>
          <li>Integration by parts is the product rule backwards: ∫u dv and ∫v du fill the rectangle difference uv|ₐᵇ.</li>
          <li>Partial fractions split a rational function into simple pieces, with cover-up coefficients A = P(r)/Q′(r).</li>
        </ul>
      </SummaryCard>
    </IntegralCalculusPageLayout>
  );
}
