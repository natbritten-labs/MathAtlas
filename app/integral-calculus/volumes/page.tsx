import React from 'react';
import type { Metadata } from 'next';
import { IntegralCalculusPageLayout } from '@/components/Calculus/Integral/IntegralCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DiskWasher } from '@/components/Calculus/Integral/Volumes/DiskWasher';
import { ShellMethod } from '@/components/Calculus/Integral/Volumes/ShellMethod';
import { CrossSections } from '@/components/Calculus/Integral/Volumes/CrossSections';

export const metadata: Metadata = {
  title: 'Volumes of Revolution | Integral Calculus | MathAtlas',
  description:
    'Spin a region about an axis and watch the solid form, then slice it into disks, washers or cylindrical shells that add up to the exact volume. Cross-sections of any shape, Cavalieri’s principle and the volume of a hemisphere.',
};

export default function VolumesPage() {
  return (
    <IntegralCalculusPageLayout slug="volumes">
      <PageHeader title="Volumes of Revolution" theme="indigo">
        <p>
          An integral adds up thin slices. Slice a solid and each slice is nearly a flat piece of known volume, so the
          same idea that measures area measures volume too. The craft is in choosing the slices: coins across the axis,
          tin cans around it, or squares and triangles standing on a base.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Disks and Washers"
          theme="indigo"
          description={
            <p>
              Press Revolve and watch the region sweep out a solid. Then raise N to fill it with thinner washers, and
              move the axis to see the holes open up.
            </p>
          }
        />
        <DiskWasher />
        <DeepDive title="The Washer Formula" accentColor="indigo">
          <p>
            Spin the region between y = f(x) and y = g(x), a ≤ x ≤ b, about the x-axis. The thin vertical strip at x,
            of width dx, sweeps out a washer: a disk of radius R(x) with a hole of radius r(x), where R is the distance
            from the axis to the far curve and r the distance to the near one. Its volume is π(R² − r²)·dx, and adding
            the washers gives
          </p>
          <p className="font-mono text-sm">V = π ∫ₐᵇ (R(x)² − r(x)²) dx.</p>
          <p>
            When the region touches the axis, r = 0 and the washers are solid disks: V = π∫f(x)² dx. About a line
            y = k instead, the radii are measured from that line, R = |f(x) − k| and r = |g(x) − k| for a region on one
            side of it. For y = √x on [0, 4] about the x-axis, π∫₀⁴ x dx = 8π.
          </p>
          <p>
            The sum of N washers is a midpoint Riemann sum for this integral, so its error shrinks like 1/N². The
            formula is the slicing method that Cavalieri and Kepler used in the early seventeenth century, made exact by
            the limit. Kepler’s Nova stereometria doliorum vinariorum (1615) measured the volumes of wine barrels this
            way.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Cylindrical Shells"
          theme="indigo"
          description={
            <p>
              Spin the region about a vertical axis and nest it in tin cans. Unroll the highlighted shell into a flat
              slab, then switch to horizontal washers and compare the two sums.
            </p>
          }
        />
        <ShellMethod />
        <DeepDive title="Why 2πrh dr" accentColor="indigo">
          <p>
            Revolve the same region about the y-axis. The strip at x, of height f(x) − g(x) and width dx, now sweeps out
            a thin cylindrical shell of radius x. Cut it down one side and lay it flat: it becomes a slab of length 2πx
            (the circumference), height f(x) − g(x) and thickness dx. So
          </p>
          <p className="font-mono text-sm">V = 2π ∫ₐᵇ x (f(x) − g(x)) dx,</p>
          <p>
            with x replaced by |x − h| for an axis x = h. The flattening is exact in the limit: a shell between radii r₁
            and r₂ has volume π(r₂² − r₁²)h = 2π·((r₁ + r₂)/2)·h·(r₂ − r₁), the circumference at its middle radius
            times its height and thickness.
          </p>
          <p>
            Washers would cut the same solid horizontally, and then each slice needs the width of the region at height
            y, which means solving y = f(x) for x. For y = sin x that requires arcsin, and the region at height y runs
            from arcsin y to π − arcsin y. Shells avoid inverting anything, which is why they are often easier by
            hand. Both methods compute the same volume, 2π² for sin x on [0, π].
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Cross-Sections and Cavalieri’s Principle"
          theme="indigo"
          description={
            <p>
              Stand squares, triangles or semicircles on a base and add up the slabs. Then shear a stack of coins, and
              slice a hemisphere and a hollowed cylinder at any height.
            </p>
          }
        />
        <CrossSections />
        <DeepDive title="Only the Slices Matter" accentColor="indigo">
          <p>
            Revolution is a special case. Any solid whose cross-section perpendicular to the x-axis has area A(x) has
            volume V = ∫ₐᵇ A(x) dx. If the base is a disc of radius 1 and every cross-section is a square standing on a
            chord, the chord at x has length w = 2√(1 − x²), the square has area 4(1 − x²), and the volume is
            ∫₋₁¹ 4(1 − x²) dx = 16/3.
          </p>
          <p>
            Bonaventura Cavalieri stated the principle in his Geometria indivisibilibus (1635): two solids that have
            equal cross-sectional areas at every height have equal volumes. A sheared stack of coins is the picture. In
            calculus language it says nothing more than that the volume depends only on A(x).
          </p>
          <p>
            The principle gives the volume of a ball. A hemisphere of radius R, cut at height z, gives a disc of area
            π(R² − z²). A cylinder of radius R and height R with a cone removed (its tip at the bottom, its base the
            cylinder’s top) gives a ring between radius z and R, of area πR² − πz², the same. So the hemisphere has the
            volume of the cylinder minus the cone, πR³ − πR³/3 = (2/3)πR³, and the whole sphere (4/3)πR³. Luca
            Valerio compared sections in this way in 1604, and Galileo retold the argument in 1638 with a bowl, the part
            of the cylinder outside the hemisphere.
          </p>
          <p>
            Archimedes had proved the two thirds some eighteen centuries before. In The Method, a text lost for centuries
            and rediscovered in a palimpsest in 1906, he explains how he found it, by a different comparison: he hangs
            the slices of a sphere and a cone from one end of a lever, and they balance the slices of a cylinder on the
            other side. Plutarch writes that he asked for a sphere and cylinder on his tomb.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>Volume is the integral of cross-sectional area: V = ∫A(x) dx, a sum of thin slabs.</li>
          <li>Spinning about a horizontal axis gives washers, V = π∫(R² − r²) dx, with radii measured from the axis.</li>
          <li>Shells nest around the axis instead, V = 2π∫(radius)(height) dx; both methods give the same volume.</li>
          <li>Equal cross-sections at every height mean equal volumes, so a hemisphere fills two thirds of its cylinder.</li>
        </ul>
      </SummaryCard>
    </IntegralCalculusPageLayout>
  );
}
