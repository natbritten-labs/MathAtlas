import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { FindTheLeakDemo } from '@/components/PartialDifferentialEquations/Sources/FindTheLeakDemo';
import { MirrorImagesDemo } from '@/components/PartialDifferentialEquations/Sources/MirrorImagesDemo';
import { SwapDemo } from '@/components/PartialDifferentialEquations/Sources/SwapDemo';

export const metadata: Metadata = {
  title: 'Point Sources | Partial Differential Equations | MathAtlas',
  description: 'Replace walls by mirror images, swap a source with a listener, and find a gas leak from a few sensors.',
};

export default function PointSourcesPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="point-sources">
      <Opening title="Point Sources">
        One heater in a cold hall, one charge near a metal wall, one leak in a chemical plant. If you know what a single point does, how much do you know about everything else?
      </Opening>

      <Part title="Walls Are Mirrors" intro="Drag the source towards the wall. Then add a second wall, a corner and a round one." demo={<MirrorImagesDemo />} minHeight={1100}>
        <Prose>
          The answer to a unit source at a point y is called the <strong>Green’s function</strong> G(x, y), after George Green, a miller’s son from Nottingham who had it printed for some fifty subscribers in 1828. In open space it is known: −(1/2π) log r in the plane and 1/(4πr) in three dimensions, at distance r from the source. Since the equation is linear, any spread-out source f is a sum of points.
        </Prose>
        <Fact kind="Theorem" name="One poke gives all answers">
          Let the region be bounded with a smooth rim, let f be smooth up to the rim, and let G(x, y) be the solution of −ΔG = (a unit source at y) that is 0 on the rim. Then u(x) = ∫ G(x, y) f(y) dy is the only solution of −Δu = f with u = 0 on the rim.
        </Fact>
        <Prose>
          For a few shapes the walls can be replaced by images, as in a mirror. A wall held at 0 needs a twin with the opposite sign, an insulated one a twin with the same sign. For most shapes there is no such trick, and G must be computed.
        </Prose>
      </Part>

      <Part title="Change Places" intro="Put walls between A and B, as crooked as you like. Then swap the heater and the thermometer." demo={<SwapDemo />} minHeight={1050}>
        <Fact kind="Theorem" name="Reciprocity">
          For the Green’s function above, G(x, y) = G(y, x). It also holds for ∇·(k∇u) with a conductivity k that differs from place to place, as long as it is the same in all directions at each place.
        </Fact>
        <Prose>
          Heat at A warms B by exactly as much as the same heat at B would warm A. If you can hear someone behind a labyrinth of screens, they can hear you just as well. A steady wind breaks the rule, because it carries things one way only.
        </Prose>
        <Drawer title="The proof in three lines">
          <p>Let u be the answer to a source at A, and v the answer to one at B. Look at the integral of k∇u·∇v over the room. Integrate by parts so that both derivatives fall on u. The edge gives nothing, because v is 0 there, and what remains is v at A.</p>
          <p>Integrate by parts the other way, so that both fall on v, and it is u at B. It was one integral all along, so v(A) = u(B).</p>
        </Drawer>
      </Part>

      <Part title="Find the Leak" intro="Place sensors, read them, and dig where the map is brightest. How few do you need?" demo={<FindTheLeakDemo />} minHeight={1250}>
        <Prose>
          Now the source is unknown and the readings are known. One could try every place in turn and solve the equation each time. There is a better way. For each sensor, solve one equation in which the wind is reversed and the sensor is the source. Its answer at a place y says what the sensor would read if the leak were at y. One solution for each sensor covers all possible leaks.
        </Prose>
        <Prose>
          This backward equation is called the <strong>adjoint</strong>. With it one can learn from a few measurements where an earthquake broke, or how to change the shape of a wing: one number of interest, thousands of possible causes, and one solution that weighs them all.
        </Prose>
      </Part>

      <Closing points={[
        'For linear equations the answer to one point source holds all the others.',
        'Without wind, source and listener can change places.',
        'Solving backwards from the sensor tests every possible cause at once.',
      ]}>
        <Link href="/partial-differential-equations/laplace-and-equilibrium" className={LINK}>Laplace and Equilibrium</Link> for the sheet without a source, <Link href="/partial-differential-equations/the-smoothing-machine" className={LINK}>The Smoothing Machine</Link> for a point source of heat in time, <ModuleLink href="/electromagnetism/electric-potential">Electric Potential</ModuleLink> for charges, and <ModuleLink href="/fourier/convolution">Convolution</ModuleLink> for sums of shifted copies.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
