import React from 'react';
import type { Metadata } from 'next';
import { VectorCalculusPageLayout } from '@/components/Calculus/Vector/VectorCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RiemannPrisms } from '@/components/Calculus/Vector/MultipleIntegrals/RiemannPrisms';
import { FubiniSlices } from '@/components/Calculus/Vector/MultipleIntegrals/FubiniSlices';
import { PolarIntegration } from '@/components/Calculus/Vector/MultipleIntegrals/PolarIntegration';

export const metadata: Metadata = {
  title: 'Double and Triple Integrals | Vector Calculus | MathAtlas',
  description:
    'Interactive multiple integrals: volume under a surface as a sum of prisms, iterated integrals as slicing in either order (Fubini), and polar coordinates with dA = r dr dθ.',
};

export default function MultipleIntegralsPage() {
  return (
    <VectorCalculusPageLayout slug="multiple-integrals">
      <PageHeader title="Double and Triple Integrals" theme="purple">
        <p>
          A single integral adds up thin strips to find an area. A double integral adds up thin prisms to find a
          volume, a mass or an average over a region of the plane. The definition is a limit of sums, but nobody
          computes it that way: you slice the solid and integrate twice, in whichever order is easier, or change to
          coordinates that fit the region.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Prisms Under a Surface"
          theme="purple"
          description={
            <p>
              Raise n and watch the prisms close in on the surface. Switch between corner and midpoint sampling and
              compare how fast the error falls in the log–log strip.
            </p>
          }
        />
        <RiemannPrisms />
        <DeepDive title="The Double Integral as a Limit" accentColor="purple">
          <p>
            Cut the rectangle R into cells of area ΔA, choose a sample point (xᵢⱼ*, yᵢⱼ*) in each, and add up the
            volumes of the prisms:
          </p>
          <p className="text-center font-mono">∬<sub>R</sub> f(x, y) dA = lim (n → ∞) ∑ᵢ ∑ⱼ f(xᵢⱼ*, yᵢⱼ*) ΔA</p>
          <p>
            For a continuous f the limit exists and does not depend on how the sample points are chosen. Where f is
            negative the prisms hang below the floor and count negatively, so the double integral is a signed volume.
            Dividing by the area of R gives the average value of f over R.
          </p>
          <p>
            How fast the sums converge depends on the sample point, just as for single integrals. On a smooth surface a
            corner sample is wrong by an amount proportional to the slope times the cell size in every cell, and these
            errors share a sign, so the total error is of order 1/n. Sampling at the centre cancels the first-order
            term by symmetry and leaves an error of order 1/n². The log–log plot shows these as lines of slope −1 and
            −2. A random sample point gives an error that fluctuates, which is the starting point of Monte Carlo
            integration.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Slicing Either Way: Fubini’s Theorem"
          theme="purple"
          description={
            <p>
              Sweep the cutting plane through the solid. Each slice has an area A(x), plotted below; the area under
              that graph is the volume. Switch the slicing direction and watch the limits change while the volume
              stays put.
            </p>
          }
        />
        <FubiniSlices />
        <DeepDive title="Iterated Integrals" accentColor="purple">
          <p>
            Slice the solid with the plane at a fixed x. The slice is a region under the curve y ↦ f(x, y), with area
            A(x) = ∫ f(x, y) dy taken across R at that x. Adding up the slices, each of thickness dx, gives the volume
            ∫ A(x) dx. This is Cavalieri’s principle (Bonaventura Cavalieri, 1635) turned into a computation:
          </p>
          <p className="text-center font-mono">∬<sub>R</sub> f dA = ∫ₐᵇ ( ∫ f(x, y) dy ) dx = ∫<sub>c</sub><sup>d</sup> ( ∫ f(x, y) dx ) dy</p>
          <p>
            Guido Fubini proved in 1907 that, for integrable functions, the double integral equals the iterated
            integrals in either order. For a rectangle the limits are constants. For other regions the inner limits
            depend on the outer variable, and reversing the order means redrawing the region: the triangle
            0 ≤ y ≤ x ≤ 1 is ∫₀¹ ∫₀ˣ … dy dx one way and ∫₀¹ ∫ᵧ¹ … dx dy the other.
          </p>
          <p>
            Reversing the order can turn an impossible integral into an easy one. ∫₀¹ ∫ᵧ¹ e<sup>x²</sup> dx dy has no
            elementary inner integral, but over the same triangle in the other order it is ∫₀¹ x e<sup>x²</sup> dx =
            (e − 1)/2. Triple integrals work the same way with one more layer: ∭<sub>E</sub> f dV is a limit of sums of boxes,
            computed as three nested single integrals, in any of six orders.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Polar Rectangles"
          theme="purple"
          description={
            <p>
              Cut a region into polar cells and see how their size grows with distance from the origin. Click a cell to
              magnify it, and compare the polar sum with a sum over Cartesian squares.
            </p>
          }
        />
        <PolarIntegration />
        <DeepDive title="Where dA = r dr dθ Comes From" accentColor="purple">
          <p>
            A polar rectangle r₀ ≤ r ≤ r₁, θ₀ ≤ θ ≤ θ₁ is the difference of two circular sectors, so its area is
          </p>
          <p className="text-center font-mono">½r₁²Δθ − ½r₀²Δθ = ½(r₁ + r₀)(r₁ − r₀)Δθ = r̄ Δr Δθ</p>
          <p>
            exactly, with r̄ the middle radius. Its sides are Δr and an arc of length about r̄Δθ, so for small cells it
            is nearly a rectangle with those sides. Summing f times these areas and letting the cells shrink gives
          </p>
          <p className="text-center font-mono">∬<sub>R</sub> f dA = ∫∫ f(r cos θ, r sin θ) r dr dθ</p>
          <p>
            The extra r is the stretching factor of the map (r, θ) ↦ (x, y), its Jacobian determinant. It is why polar
            coordinates tame integrals like ∬ e<sup>−(x²+y²)</sup> dA over the whole plane: with r dr dθ the inner integral
            ∫ r e<sup>−r²</sup> dr has an elementary antiderivative, the answer is π, and taking a square root gives the
            famous ∫ e<sup>−x²</sup> dx = √π over the whole line.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A double integral is the limit of sums of prism volumes f ΔA: a signed volume under the surface.</li>
          <li>Fubini: integrate the slice areas, slicing in x or in y; the volume is the same either way.</li>
          <li>
            Over non-rectangular regions the inner limits depend on the outer variable, and reversing the order means
            redescribing the region.
          </li>
          <li>In polar coordinates dA = r dr dθ, because cells far from the origin are proportionally bigger.</li>
        </ul>
      </SummaryCard>
    </VectorCalculusPageLayout>
  );
}
