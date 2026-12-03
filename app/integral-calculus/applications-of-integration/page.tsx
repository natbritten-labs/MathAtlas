import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { IntegralCalculusPageLayout } from '@/components/Calculus/Integral/IntegralCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ArcLength } from '@/components/Calculus/Integral/Applications/ArcLength';
import { CenterOfMass } from '@/components/Calculus/Integral/Applications/CenterOfMass';
import { PumpingWork } from '@/components/Calculus/Integral/Applications/PumpingWork';

export const metadata: Metadata = {
  title: 'Arc Length, Balance and Work | Integral Calculus | MathAtlas',
  description:
    'Integrals add up more than area. Measure a curve with ever finer polylines, balance a plate on its centre of mass, and add up the work to pump a tank dry, layer by layer.',
};

export default function ApplicationsOfIntegrationPage() {
  return (
    <IntegralCalculusPageLayout slug="applications-of-integration">
      <PageHeader title="Arc Length, Balance and Work" theme="indigo">
        <p>
          The recipe behind every integral is the same: chop something into small pieces, approximate each piece
          by something simple, add, and let the pieces shrink. Applied to a curve it gives length, to a plate its balance
          point, and to a tank of water the energy needed to empty it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Length of a Curve"
          theme="indigo"
          description={
            <p>
              Press Double and watch the inscribed polyline creep up on the true length. Drag across the curve to
              magnify one chord, and switch on the surface of revolution.
            </p>
          }
        />
        <ArcLength />
        <DeepDive title="Where √(1 + f′²) Comes From" accentColor="indigo">
          <p>
            A chord from x to x + Δx rises Δy, so by Pythagoras its length is √(Δx² + Δy²) = √(1 + (Δy/Δx)²)·Δx. By the
            mean value theorem, Δy/Δx equals f′ at some point inside the chord, so the polyline length is exactly a
            Riemann sum for
          </p>
          <p className="font-mono text-sm">L = ∫ₐᵇ √(1 + f′(x)²) dx.</p>
          <p>
            The integrand is rarely friendly. Even for the parabola y = x² it needs a logarithm, and for y = sin x the
            integral is elliptic, with no formula in elementary functions. The happy exceptions are worth knowing: for
            the catenary y = cosh x, 1 + sinh² x = cosh² x, so the length from −1 to 1 is 2 sinh 1; for y = x<sup>3/2</sup>,
            1 + (9/4)x is a perfect target for substitution. The curve y = x<sup>3/2</sup> (the semicubical parabola) was
            among the first curves to be measured exactly: William Neile rectified it in 1657.
          </p>
          <p>
            Spin the curve about the x-axis and each chord sweeps out a slice of a cone, a frustum, with area
            π(r₁ + r₂)·ds. In the limit, the surface area is S = 2π∫ₐᵇ |f(x)|√(1 + f′(x)²) dx. For the quarter circle,
            that gives a hemisphere of area 2π, exactly as Archimedes found.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Balance Point of a Plate"
          theme="indigo"
          description={
            <p>
              Drag the pin along the plate and let go. It tips towards the heavier side unless the pin is directly at
              the centre of mass. Make the plate denser at one end and watch the target move.
            </p>
          }
        />
        <CenterOfMass />
        <DeepDive title="Moments and Pappus’s Theorem" accentColor="indigo">
          <p>
            Cut the plate into vertical strips. The strip at x has width dx, height f(x) − g(x) and density ρ(x), so
            its mass is dm = ρ(f − g) dx, sitting at horizontal position x and at mid-height (f + g)/2. Weighting each
            position by its mass gives the moments
          </p>
          <p className="font-mono text-sm">
            M = ∫ρ(f − g) dx,  M<sub>y</sub> = ∫xρ(f − g) dx,  M<sub>x</sub> = ∫ρ(f² − g²)/2 dx,
          </p>
          <p>
            and the centre of mass is (x̄, ȳ) = (M<sub>y</sub>/M, M<sub>x</sub>/M). The plate balances on a pin at x̄ because the torque
            about that point, ∫(x − x̄) dm, is zero; that is exactly what the definition of x̄ says. For uniform density
            ρ cancels and (x̄, ȳ) is the centroid, a purely geometric point. A centroid need not lie on the plate:
            the lens between y = x and y = x² has it at (1/2, 2/5), which is inside, but a crescent can have it in the
            hole.
          </p>
          <p>
            Pappus of Alexandria noticed, in the fourth century AD, that spinning a region about an axis it does not cross gives a
            solid of volume V = A · 2πȳ: the area times the distance travelled by the centroid. Under y = √x on [0, 4]
            the area is 16/3 and the centroid sits at ȳ = 3/4, so V = (16/3)·2π·(3/4) = 8π, the same as the disks in{' '}
            <Link href="/integral-calculus/volumes" className="text-indigo-600 dark:text-indigo-400 hover:underline">Volumes of Revolution</Link>. The demo checks the same identity live for any plate above the axis. Paul Guldin
            rediscovered the theorem in the seventeenth century, so it is sometimes called Guldin’s rule.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Pumping Out a Tank"
          theme="indigo"
          description={
            <p>
              Pick a tank and press Pump. Each layer of water is lifted to the outlet, and the tally adds up its work.
              Raise the spout, lower the water, and compare the shapes.
            </p>
          }
        />
        <PumpingWork />
        <DeepDive title="Work When the Distance Varies" accentColor="indigo">
          <p>
            Lifting a weight F through a distance d takes work W = F·d, measured in joules. Water in a tank is not
            lifted as one object: water near the bottom travels further than water near the top. So slice it. The layer
            at height y with thickness dy has volume A(y) dy, mass ρA(y) dy and weight ρgA(y) dy, and travels h − y to
            the outlet. Adding the layers,
          </p>
          <p className="font-mono text-sm">W = ∫₀ᵈ ρ g A(y) (h − y) dy.</p>
          <p>
            For the full cylinder of radius 1.5 m and height 3 m, pumped over the rim, A(y) = 2.25π and the integral is
            9800 · 2.25π · ∫₀³ (3 − y) dy = 9800 · 2.25π · 4.5 ≈ 311.7 kJ. The answer is also the weight of the water
            times the distance its centre of mass rises, here 1.5 m. A full cone standing on its point keeps most of its
            water near the top: its centre of mass is three quarters of the way up, so on average each kilogram rises
            only a quarter of the depth.
          </p>
          <p>
            A spring is the other classic case: the force grows as you stretch. Hooke’s law says F = kx, so the work to
            stretch it by x is ∫₀ˣ ks ds = ½kx², the area of a triangle under the force line. Doubling the stretch
            quadruples the energy stored.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>Arc length is the limit of inscribed polylines: L = ∫√(1 + f′(x)²) dx.</li>
          <li>Spinning a curve gives a surface of area 2π∫|f|√(1 + f′²) dx, a sum of thin cone frusta.</li>
          <li>The centre of mass is a ratio of integrals, x̄ = ∫x dm / ∫dm, and a plate balances on it.</li>
          <li>Work adds force times distance over every slice: pumping a tank costs ∫ρgA(y)(h − y) dy.</li>
        </ul>
      </SummaryCard>
    </IntegralCalculusPageLayout>
  );
}
