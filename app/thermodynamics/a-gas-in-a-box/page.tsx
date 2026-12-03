import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ABellCurveFromCollisions } from '@/components/Thermo/Gas/ABellCurveFromCollisions';
import { OneTemperature } from '@/components/Thermo/Gas/OneTemperature';
import { WhatPushesOnTheWalls } from '@/components/Thermo/Gas/WhatPushesOnTheWalls';

export const metadata: Metadata = {
  title: 'A Gas in a Box | Thermodynamics | MathAtlas',
  description:
    'Heat is motion. Fill a box with bouncing particles, measure the pressure they make and the temperature they share, and watch a bell curve of speeds appear from nothing but collisions.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function AGasInABoxPage() {
  return (
    <ThermoPageLayout slug="a-gas-in-a-box">
      <PageHeader title="A Gas in a Box" theme="rose">
        <p>
          The air round you is mostly empty space, crossed by molecules that move faster than sound and each collide
          billions of times a second.
        </p>
        <p>
          Pressure is the patter of those molecules on the walls, and temperature is how energetically they move. Here
          you can measure both.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="What Pushes on the Walls"
          theme="rose"
          description={
            <p>
              Begin with one disc and watch its separate kicks, then press 10, 100 and 300 and see them blur into a
              steady push. Drag the wall, and change the temperature, the mass and the size of the discs.
            </p>
          }
        />
        <WhatPushesOnTheWalls />
        <DeepDive title="From 2mv to PV = NkT" accentColor="rose">
          <p>
            A molecule of mass m meets a wall with speed v<sub>x</sub> towards it and bounces straight back, so its
            momentum changes by 2mv<sub>x</sub>. In a box of length L it returns after 2L/v<sub>x</sub>. Kick times rate
            gives an average force mv<sub>x</sub>
            <sup>2</sup>/L. Collisions with other molecules do not spoil this: they pass momentum along without losing any.
            Add up N molecules and divide by the area of the wall, and the box’s volume V appears:
          </p>
          <p className={FORMULA}>
            PV = N × (average of mv<sub>x</sub>
            <sup>2</sup>)
          </p>
          <p>
            In three dimensions v<sup>2</sup> = v<sub>x</sub>
            <sup>2</sup> + v<sub>y</sub>
            <sup>2</sup> + v<sub>z</sub>
            <sup>2</sup> and no direction is special, so mv<sub>x</sub>
            <sup>2</sup> averages a third of mv<sup>2</sup>, and PV is two-thirds of the total kinetic energy. In the flat
            gas of the demo there are two directions, and PA equals the total kinetic energy. Either way, calling the average of
            mv<sub>x</sub>
            <sup>2</sup> “kT” gives PV = NkT. Daniel Bernoulli published this picture, and the conclusion that pressure
            grows as the square of the speed, in <em>Hydrodynamica</em> in 1738. Hardly anyone took it up for a century. See
            also:{' '}
            <Link href="/classical-mechanics/momentum-and-collisions" className={LINK}>
              Momentum and Collisions
            </Link>
            .
          </p>
          <p>
            The raggedness of the push is counting statistics. If n hits arrive at random in some interval, their total
            varies by about 1/√n of itself, and n is proportional to N. A wall of one square centimetre in ordinary air is struck
            about 3 × 10<sup>23</sup> times a second, so the pressure averaged over even a millisecond is steady to about one part in ten thousand
            million. See also:{' '}
            <Link href="/probability/law-of-large-numbers" className={LINK}>
              The Law of Large Numbers
            </Link>
            .
          </p>
          <p>
            Chemists count in moles, 6.02214076 × 10<sup>23</sup> at a time, and write PV = nRT with R = 8.314 J/(mol K)
            for n moles. A mole of any ideal gas at 0 °C and one atmosphere fills 22.4 litres. That atmosphere presses with 101 325 N on each square
            metre, the weight of about 10 tonnes; we do not notice because it presses from every side. A
            molecule of air travels about 70 nm between collisions, some two hundred times its own diameter, and has about seven
            thousand million of them a second. Real molecules also take up room, as the fat discs do, and attract one another, as
            the discs do not.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One Temperature"
          theme="rose"
          description={
            <p>
              Watch a hot light gas and a cold heavy gas agree on one temperature through a wall of jiggling atoms, then
              change the numbers and masses and see which quantity it is that agrees. The other tabs give both the same heat, bring in a third body, and turn to real gases.
            </p>
          }
        />
        <OneTemperature />
        <DeepDive title="What a Thermometer Measures" accentColor="rose">
          <p>
            When a heavy disc and a light one collide, energy may pass either way. On average it passes from the one
            with more kinetic energy to the one with less, until the averages are equal. The result is
            called <em>equipartition</em>. At temperature T every independent direction of motion of every particle, light or heavy, has average kinetic energy
            ½kT. That makes kT for a disc in the plane and (3/2)kT for a molecule in space. It fixes the speeds too,
            since ½mv<sup>2</sup> is the same for all: at one temperature the r.m.s. speed goes as 1/√m.
          </p>
          <p>
            So temperature is not the energy of a body, which grows with its size. Nor is it heat. Heat is the name for energy on its way from one
            body to another because of a difference in temperature. There is no heat stored in a kettle; there is energy, some of which may leave as heat. A
            thermometer is any body small enough not to disturb what it touches, with some property that shows its own temperature. It
            always reports its own; what makes it useful is that two bodies which each agree with a third agree
            with each other. That is the <em>zeroth law</em>, numbered late because the first and second already had their names.
          </p>
          <p>
            Cool a gas at constant volume and its pressure falls along a straight line. Extend the line and it reaches zero at
            −273.15 °C, whatever the gas, though every real gas turns liquid or solid first. That is absolute zero, the 0 of the kelvin scale. Since 2019 the
            kelvin has been defined by fixing Boltzmann’s constant at exactly k = 1.380649 × 10<sup>−23</sup> joules per kelvin, so a temperature is
            in effect an energy quoted in unusual units: 300 K is about 4.1 × 10<sup>−21</sup> J. In this classical picture all motion would stop at
            absolute zero; in quantum mechanics it does not, and a least “zero-point” motion remains. See also:{' '}
            <Link href="/quantum-field-theory/fields-from-oscillators" className={LINK}>
              From Oscillators to Fields
            </Link>
            .
          </p>
          <p>
            Molecules near the edge of the atmosphere leave if they move faster than about 11 km/s. The
            fraction that do falls off roughly as e to the power −mv<sup>2</sup>/2kT, so a modest difference in mass makes an
            enormous difference in lifetime: hydrogen goes, nitrogen stays. It matters that the air up there is at 1000 K or more. The
            Moon, with an escape speed of 2.4 km/s, has kept almost no air at all.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Bell Curve from Collisions"
          theme="rose"
          description={
            <p>
              Press Play and watch a crowd of equal speeds turn into a smooth spread of speeds within a few collisions. Try
              the other three starts, lay the predicted curves over the bars, and tap a disc to follow it.
            </p>
          }
        />
        <ABellCurveFromCollisions />
        <DeepDive title="Maxwell’s Argument and Boltzmann’s H" accentColor="rose">
          <p>
            In 1860 James Clerk Maxwell found the curve without following a single collision. Suppose that the spread of velocities is the
            same in every direction, so that the density depends on the speed alone, and that a molecule’s velocity to the right
            tells you nothing about its velocity upwards, so that the density is a product. Then
          </p>
          <p className={FORMULA}>
            f(v<sub>x</sub>) f(v<sub>y</sub>) f(v<sub>z</sub>) depends only on v<sub>x</sub>
            <sup>2</sup> + v<sub>y</sub>
            <sup>2</sup> + v<sub>z</sub>
            <sup>2</sup>
          </p>
          <p>
            A product that depends only on a sum must be an exponential of that sum, and so f(v<sub>x</sub>) is a bell curve, e to the power
            −mv<sub>x</sub>
            <sup>2</sup>/2kT, with variance kT/m. The second assumption was the weak point, and Maxwell gave a better argument from collisions in 1867. See also:{' '}
            <Link href="/probability/central-limit" className={LINK}>
              The Central Limit Theorem
            </Link>
            .
          </p>
          <p>
            The speed is a different matter from a component. There are more ways to be moving fast than slow: the velocities of speed v lie on a
            circle of length 2πv in the plane, or a sphere of area 4πv<sup>2</sup> in space. Multiplying by that gives the two densities
          </p>
          <p className={FORMULA}>
            plane: (mv/kT) e<sup>−mv²/2kT</sup> &nbsp;&nbsp;&nbsp; space: 4π(m/2πkT)<sup>3/2</sup> v<sup>2</sup> e
            <sup>−mv²/2kT</sup>
          </p>
          <p>
            In space the most likely, mean and r.m.s. speeds are √(2kT/m), √(8kT/πm) and √(3kT/m); in the plane they are
            √(kT/m), √(πkT/2m) and √(2kT/m). Otto Stern measured molecular speeds directly with beams in the 1920s, and later experiments of the same kind traced out the whole curve.
          </p>
          <p>
            In 1872 Ludwig Boltzmann showed why collisions lead there. Assuming that molecules about to collide are
            uncorrelated, the quantity H = Σ f ln f can only fall, and it stops falling exactly at Maxwell’s distribution. The assumption hides a direction of time, since molecules that have just
            collided <em>are</em> correlated, and what you see in the demo is a fall followed by fluctuations, not a law without exceptions. Reversing the sign
            turns H into an entropy. See also:{' '}
            <Link href="/thermodynamics/the-arrow-of-time" className={LINK}>
              The Arrow of Time
            </Link>
            ,{' '}
            <Link href="/information-theory/shannon-entropy" className={LINK}>
              Shannon Entropy
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Pressure is a great many small kicks: 2mv at a time, v/2L times a second, and steady only because there are so many.</li>
          <li>For an ideal gas PV = NkT, whatever the molecules weigh; molecules that take up room press a little harder.</li>
          <li>Temperature is the average kinetic energy per particle: not the speed, not the total energy, and not heat.</li>
          <li>Collisions turn any starting speeds into Maxwell’s curve, and one molecule’s history traces the same curve as the crowd.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
