import React from 'react';
import type { Metadata } from 'next';
import { VectorCalculusPageLayout } from '@/components/Calculus/Vector/VectorCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RollingCurves } from '@/components/Calculus/Vector/Polar/RollingCurves';
import { PolarGrapher } from '@/components/Calculus/Vector/Polar/PolarGrapher';
import { PolarArea } from '@/components/Calculus/Vector/Polar/PolarArea';

export const metadata: Metadata = {
  title: 'Parametric and Polar Curves | Vector Calculus | MathAtlas',
  description:
    'Curves traced by a moving point: cycloids, cardioids and astroids drawn by rolling wheels, roses and spirals in polar coordinates, and the area a sweeping ray encloses, ½∫r² dθ.',
};

export default function ParametricAndPolarPage() {
  return (
    <VectorCalculusPageLayout slug="parametric-and-polar">
      <PageHeader title="Parametric and Polar Curves" theme="purple">
        <p>
          Not every curve is the graph of a function. A point on a bicycle wheel loops and cusps, a spiral winds round
          and round, a rose doubles back through its centre. Describe such curves by where a moving point is at each
          moment, (x(t), y(t)), or by how far it is from the origin in each direction, r = f(θ), and calculus works on
          them just as well: velocities, lengths, slopes and areas.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Rolling Wheels"
          theme="purple"
          description={
            <p>
              Roll a wheel along a line, around a circle or inside one, and move the pen in or out. The pink arrow is the
              pen’s velocity: watch it shrink to nothing at every cusp.
            </p>
          }
        />
        <RollingCurves />
        <DeepDive title="Cycloids, Clocks and the Fastest Descent" accentColor="purple">
          <p>
            A wheel of radius r that has turned through angle t without slipping has rolled a distance rt, so its centre
            is at (rt, r). The pen, at distance d from the centre, has turned with it:
          </p>
          <p className="font-mono text-sm">x(t) = rt − d sin t,  y(t) = r − d cos t,  velocity (r − d cos t, d sin t).</p>
          <p>
            With the pen on the rim (d = r) the velocity is r(1 − cos t, sin t), which is zero when t = 0, 2π, 4π, …:
            the pen stops dead each time it touches the ground, which is why the cycloid has cusps rather than smooth
            bottoms. Its speed is r√(2 − 2cos t) = 2r|sin(t/2)|, so one arch has length
          </p>
          <p className="font-mono text-sm">∫₀<sup>2π</sup> 2r sin(t/2) dt = 8r,  and area under it ∫ y dx = ∫₀<sup>2π</sup> r²(1 − cos t)² dt = 3πr².</p>
          <p>
            Gilles de Roberval found the area, three times the wheel’s, around 1634, and Christopher Wren the length,
            four times the wheel’s diameter, in 1658. Christiaan Huygens showed that a bead sliding on an upside-down
            cycloid reaches the bottom in the same time wherever it starts (the tautochrone), and in his Horologium
            Oscillatorium of 1673 he described a pendulum swinging between cycloidal cheeks so that its bob follows a
            cycloid and keeps time whatever the size of its swing.
          </p>
          <p>
            In June 1696 Johann Bernoulli challenged the mathematicians of Europe in the Acta Eruditorum: along what curve
            does a bead slide from one point to a lower one in the least time? Solutions came from Johann himself, his
            brother Jakob, Leibniz, l’Hôpital and, anonymously, Newton, and the answer was again the cycloid. Jakob’s
            method grew into the calculus of variations.
          </p>
          <p>
            Rolling around a circle of radius R gives epicycloids (outside) and hypocycloids (inside). With R/r a whole
            number k the curve closes with k cusps: the cardioid (k = 1), nephroid (2), deltoid (3, inside) and astroid
            (4, inside). A wheel rolling inside a circle twice its size draws a straight diameter, a device known as the
            Tusi couple after the 13th-century astronomer Nasir al-Din al-Tusi.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Graphing in Polar Coordinates"
          theme="purple"
          description={
            <p>
              A ray sweeps round and the point at distance r = f(θ) traces the curve. Watch the ordinary graph of r
              against θ on the right: each hump becomes a petal, and each dip below zero a petal on the far side.
            </p>
          }
        />
        <PolarGrapher />
        <DeepDive title="Reading r = f(θ)" accentColor="purple">
          <p>
            A polar point (r, θ) sits at x = r cos θ, y = r sin θ: turn to angle θ, then walk r. When r is negative you
            walk backwards, landing on the opposite ray, at angle θ + π. That convention is what lets a single formula
            like cos 3θ draw all three petals of a rose: on the stretches where cos 3θ &lt; 0, the petal appears on the
            far side.
          </p>
          <p>
            The graph of r against θ is the key to sketching. Where r = 0 the curve passes through the origin, heading
            along the ray at that angle; where |r| is largest it is furthest out; and a symmetry of the graph is a symmetry
            of the curve (f(−θ) = f(θ) means a mirror image across the x-axis).
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Roses cos(kθ): k petals for odd k, 2k for even k.</li>
            <li>Limaçons b + cos θ: an inner loop for 0 &lt; b &lt; 1, the cardioid at b = 1, a dimple for 1 &lt; b &lt; 2, and an oval for b ≥ 2.</li>
            <li>The Archimedean spiral r = cθ, with equally spaced turns, studied in Archimedes’ On Spirals.</li>
            <li>
              The logarithmic spiral r = ae<sup>bθ</sup>, which crosses every ray at the same angle. Jakob Bernoulli called it the
              spira mirabilis and asked for one on his tombstone; the mason carved an Archimedean spiral instead.
            </li>
            <li>The lemniscate r² = cos 2θ of Jakob Bernoulli (1694), defined only where cos 2θ ≥ 0.</li>
            <li>Temple Fay’s butterfly curve (1989), which needs θ to run through 24π to close up.</li>
          </ul>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Area Swept by a Ray"
          theme="purple"
          description={
            <p>
              Fill a polar region with thin wedges and add up their areas. Drag the two rays, refine the wedges, and drag
              the pink point to see the tangent line. Try the limaçon’s inner loop.
            </p>
          }
        />
        <PolarArea />
        <DeepDive title="Wedges Instead of Rectangles" accentColor="purple">
          <p>
            In Cartesian coordinates we slice area into thin rectangles. In polar coordinates the natural slice is a thin
            wedge: a sector of a circle of radius r and angle Δθ, whose area is the fraction Δθ/2π of πr², that is
            ½r²Δθ. Adding the wedges and letting Δθ → 0 gives
          </p>
          <p className="font-mono text-sm">A = ½∫ r² dθ  from θ₁ to θ₂.</p>
          <p>
            One petal of cos 3θ runs from θ = −π/6 to π/6, where r returns to 0, and has area ½∫ cos² 3θ dθ = π/12 (for
            cos kθ, π/(4k)). The cardioid 1 + cos θ gives ½∫₀<sup>2π</sup> (1 + 2cos θ + cos² θ) dθ = 3π/2. The limits are the
            whole difficulty: find where r = 0 to know where a loop begins and ends, and check whether the sweep covers
            any region twice. For the limaçon 1/2 + cos θ, r is negative for θ between 2π/3 and 4π/3, and that sweep
            draws the inner loop, of area π/4 − 3√3/8. Integrating from 0 to 2π counts the inner loop twice.
          </p>
          <p>
            Slopes come from the chain rule. With x = r cos θ and y = r sin θ, where r depends on θ,
          </p>
          <p className="font-mono text-sm">dy/dx = (dy/dθ)/(dx/dθ) = (r′ sin θ + r cos θ)/(r′ cos θ − r sin θ).</p>
          <p>
            The tangent is horizontal where the numerator is 0 and vertical where the denominator is 0. At the origin,
            where r = 0 and r′ ≠ 0, the formula collapses to tan θ: the curve leaves the origin along the ray itself.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A parametric curve (x(t), y(t)) has velocity (x′(t), y′(t)); cusps appear where the velocity is zero.</li>
          <li>Arc length is ∫√(x′² + y′²) dt: one arch of a cycloid has length 8r and area 3πr².</li>
          <li>In polar coordinates x = r cos θ, y = r sin θ, and a negative r is plotted on the opposite ray.</li>
          <li>Polar area is ½∫r² dθ, built from wedges; the limits, where r = 0, decide what is counted and how often.</li>
        </ul>
      </SummaryCard>
    </VectorCalculusPageLayout>
  );
}
