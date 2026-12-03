import React from 'react';
import type { Metadata } from 'next';
import { IntegralCalculusPageLayout } from '@/components/Calculus/Integral/IntegralCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PIntegralRace } from '@/components/Calculus/Integral/Improper/PIntegralRace';
import { GabrielsHorn } from '@/components/Calculus/Integral/Improper/GabrielsHorn';
import { GaussianIntegral } from '@/components/Calculus/Integral/Improper/GaussianIntegral';

export const metadata: Metadata = {
  title: 'Improper Integrals | Integral Calculus | MathAtlas',
  description:
    'Infinite regions with finite area: the p-test for ∫ x⁻ᵖ at infinity and at zero, Gabriel’s horn with finite volume and infinite surface area, and the Gaussian integral √π computed by cylindrical shells.',
};

export default function ImproperIntegralsPage() {
  return (
    <IntegralCalculusPageLayout slug="improper-integrals">
      <PageHeader title="Improper Integrals" theme="indigo">
        <p>
          A region that stretches out to infinity can still have a finite area, as long as it thins out fast
          enough. Deciding how fast is fast enough is the business of improper integrals, and the answers
          range from the predictable to the paradoxical: a horn you can fill with paint but never paint, and
          a bell curve whose area is the square root of π.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The p-Test"
          theme="indigo"
          description={
            <p>
              Push R out towards 10⁸ and watch the area under x⁻ᵖ. Then move p across 1, and switch to the
              spike between 0 and 1, where the verdict flips.
            </p>
          }
        />
        <PIntegralRace />
        <DeepDive title="Infinity as a Limit" accentColor="indigo">
          <p>
            An integral over an infinite interval is defined as a limit: ∫₁<sup>∞</sup> f(x) dx = lim as R → ∞ of ∫₁ᴿ f(x)
            dx. If the limit exists the integral converges; otherwise it diverges. Likewise an integrand that
            blows up at 0 is handled by ∫₀¹ f = lim as ε → 0⁺ of ∫<sub>ε</sub>¹ f.
          </p>
          <p>
            For f(x) = x⁻ᵖ everything is explicit. When p ≠ 1, ∫₁ᴿ x⁻ᵖ dx = (R<sup>1−p</sup> − 1)/(1 − p), which tends to
            1/(p − 1) if p &gt; 1 and to infinity if p &lt; 1. At p = 1 the antiderivative is ln x and the area is
            ln R, unbounded but very slow. Near 0 the exponents swap roles: ∫₀¹ x⁻ᵖ dx converges exactly when p
            &lt; 1. No power converges at both ends, and p = 1 diverges at both.
          </p>
          <p>
            These integrals are the measuring sticks for everything else. By the comparison test, if 0 ≤ f ≤ g
            and ∫g converges, so does ∫f; so 1/(x² + 1) has a finite tail because it is below x⁻². The same
            dividing line p = 1 separates the convergent series ∑ 1/nᵖ from the divergent ones, through the
            integral test.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Gabriel’s Horn"
          theme="indigo"
          description={
            <p>
              Lengthen the horn and pour in paint, then switch to painting its outside. The volume never
              reaches π; the surface area never stops growing.
            </p>
          }
        />
        <GabrielsHorn />
        <DeepDive title="Torricelli’s Paradox" accentColor="indigo">
          <p>
            Spin y = 1/x, x ≥ 1, about the x-axis. By disks, the volume out to L is π∫₁ᴸ x⁻² dx = π(1 − 1/L),
            which tends to π. The surface area is 2π∫₁ᴸ (1/x)√(1 + 1/x⁴) dx, and since the square root is at
            least 1 this is at least 2π ln L, which grows without bound. So the infinite horn has finite volume
            and infinite surface area.
          </p>
          <p>
            Evangelista Torricelli found the solid in the early 1640s and published it in his Opera geometrica
            of 1644. A solid of infinite length with finite volume shocked his contemporaries, and philosophers
            argued about what it meant for decades. The name Gabriel’s horn, after the archangel’s trumpet, came
            much later.
          </p>
          <p>
            The paradox in its modern form: you can fill the horn with π units of paint, which surely coats the
            inside, yet painting the surface takes infinitely much. The resolution is that mathematical paint
            and real paint behave differently. A coat of real paint has some thickness τ, so it uses about τ
            times the area, which is infinite; but past x = 1/τ the horn is narrower than the coat, so the
            paint inside does not form a coat of thickness τ there at all. A coat of mathematical paint has
            zero thickness and uses no volume, however large the area.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Area Under the Bell Curve"
          theme="indigo"
          description={
            <p>
              Build the volume under z = e<sup>−(x² + y²)</sup> from cylindrical shells and watch the total approach π;
              then rebuild it from slices, which gives the square of the area under the bell curve.
            </p>
          }
        />
        <GaussianIntegral />
        <DeepDive title="Squaring the Integral" accentColor="indigo">
          <p>
            Call I = ∫ e<sup>−x²</sup> dx over the whole line. It converges, since e<sup>−x²</sup> ≤ e<sup>−|x|</sup> once |x| ≥ 1, but
            e<sup>−x²</sup> has no elementary antiderivative, so the usual route is closed. The trick is to compute I²
            instead:
          </p>
          <p className="font-mono text-sm">I² = ∫e<sup>−x²</sup>dx · ∫e<sup>−y²</sup>dy = ∬ e<sup>−(x² + y²)</sup> dx dy,</p>
          <p>
            the volume under a surface of revolution. In polar coordinates the area element is r dr dθ, and
            the extra factor r is what makes it work: ∫₀<sup>2π</sup> ∫₀<sup>∞</sup> e<sup>−r²</sup> r dr dθ = 2π·½ = π. So I = √π ≈ 1.77245.
            Cutting the volume into cylindrical shells is the same calculation done by hand: the shell at radius
            r has volume 2πr·e<sup>−r²</sup>·dr, and 2πr·e<sup>−r²</sup> is the derivative of −π e<sup>−r²</sup>.
          </p>
          <p>
            Laplace evaluated the integral in the late eighteenth century, and the squaring argument is
            traditionally credited to Poisson. It is why the normal distribution has the constant 1/√(2π) in
            front: that factor makes the total area under the bell curve exactly 1.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>An improper integral is a limit of ordinary integrals; it converges when that limit is finite.</li>
          <li>∫₁<sup>∞</sup> x⁻ᵖ dx converges exactly when p &gt; 1, and ∫₀¹ x⁻ᵖ dx exactly when p &lt; 1; at p = 1 both grow like a logarithm.</li>
          <li>Gabriel’s horn has finite volume π but infinite surface area, because 1/x² is integrable at infinity and 1/x is not.</li>
          <li>Squaring the Gaussian integral turns it into a volume that shells compute exactly: ∫ e<sup>−x²</sup> dx = √π.</li>
        </ul>
      </SummaryCard>
    </IntegralCalculusPageLayout>
  );
}
