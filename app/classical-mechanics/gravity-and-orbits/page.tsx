import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GettingToMars } from '@/components/Mechanics/Orbits/GettingToMars';
import { KeplersLawsByMeasurement } from '@/components/Mechanics/Orbits/KeplersLawsByMeasurement';
import { ThrowAMoon } from '@/components/Mechanics/Orbits/ThrowAMoon';
import { GM_EARTH, SIDEREAL_DAY_S, moonTest, planetByName, radiusForPeriod } from '@/lib/mechanics/orbits';

export const metadata: Metadata = {
  title: 'Gravity and Orbits | Classical Mechanics | MathAtlas',
  description:
    'One inverse-square force gives every ellipse, parabola and hyperbola in the sky. Throw a ball into orbit, check Kepler’s three laws by measurement, weigh the Sun, plan a transfer to Mars and steal speed from Jupiter.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function GravityAndOrbitsPage() {
  const moon = moonTest();
  const geostationary = Math.round(radiusForPeriod(GM_EARTH, SIDEREAL_DAY_S));
  const equator = Math.round(planetByName('Earth').radius);
  return (
    <MechanicsPageLayout slug="gravity-and-orbits">
      <PageHeader title="Gravity and Orbits" theme="orange">
        <p>
          The Moon is falling. It falls towards the Earth every second, exactly as an apple does, and keeps missing
          because it is also moving sideways.
        </p>
        <p>One law of force, weakening with the square of the distance, turns that single idea into every orbit in the sky.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Throw a Moon"
          theme="orange"
          description={
            <p>
              Drag the blue arrow at the top of the mountain and let go. Throw a little harder each time until the ball
              goes all the way round, then harder still until it never comes back.
            </p>
          }
        />
        <ThrowAMoon />
        <DeepDive title="Universal Gravitation and the Moon Test" accentColor="orange">
          <p>
            Newton’s law says that any two bodies pull on each other, along the line joining them, with a force
            proportional to both masses and to the inverse square of the distance:
          </p>
          <p className={FORMULA}>
            F = GMm/r<sup>2</sup>
          </p>
          <p>
            The orbiting body’s own mass m cancels from F = ma, so a pebble and a moon thrown alike follow the same path.
            A circle of radius r at speed v needs an acceleration v<sup>2</sup>/r towards the centre, and gravity supplies
            GM/r<sup>2</sup>; setting them equal gives v = √(GM/r). The potential energy that goes with the force is
            −GMm/r, zero at infinity, and a body with just enough kinetic energy to bring the total to zero has v =
            √(2GM/r): escape speed, √2 times the circular speed, in any direction that does not hit the ground.
          </p>
          <p>
            The law can be tested from your own garden. The Moon is about 60 Earth radii away ({moon.ratio.toFixed(1)}),
            so if gravity weakens as the square of the distance its acceleration should be g/60<sup>2</sup> ={' '}
            {(moon.over3600 * 1000).toFixed(3)} mm/s<sup>2</sup>. From its distance, 384,400 km, and its period, 27.32
            days, v<sup>2</sup>/r comes to {(moon.measured * 1000).toFixed(3)} mm/s<sup>2</sup>. In his old age Newton
            told William Stukeley and others that the sight of a falling apple had set him thinking about the Moon. The
            picture of a cannon on a mountain is in his <em>A Treatise of the System of the World</em>, published in
            1728, after his death. G is so small that it was not measured until Henry Cavendish did so in 1798, with lead
            balls on a twisting wire. Since g and the size of the Earth were known, the measurement “weighed the Earth”.
          </p>
          <p>
            The curve under the demo is the <em>effective potential</em>. The speed across the line from the centre is
            fixed by the angular momentum at L/mr, so its kinetic energy, L<sup>2</sup>/2mr<sup>2</sup>, depends only on
            the distance and can be counted with the potential energy. What is left is a one-dimensional problem: a bead
            on the hill L<sup>2</sup>/2mr<sup>2</sup> − GMm/r. The left-hand wall is why a planet with any sideways
            motion at all does not fall in. For most force laws the distance and the direction repeat at different
            rates and the orbit is a rosette. Joseph Bertrand proved in 1873 that only two central forces make every
            bound orbit close: the inverse square and the spring. See also:{' '}
            <Link href="/classical-mechanics/work-and-energy" className={LINK}>
              Work and Energy
            </Link>{' '}
            (Reading the Hill).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Kepler’s Laws by Measurement"
          theme="orange"
          description={
            <p>
              Watch two changing distances add up to the same number, shade the area a planet sweeps in equal times, and
              tap to put planets on the straight line. Then use one satellite to weigh the Sun.
            </p>
          }
        />
        <KeplersLawsByMeasurement />
        <DeepDive title="From Tycho’s Tables to Newton’s Proof" accentColor="orange">
          <p>
            Johannes Kepler found his laws in Tycho Brahe’s observations, the best then in existence. The
            first two, ellipses with the Sun at a focus and equal areas in equal times, came out of years of struggle with
            the orbit of Mars and appeared in <em>Astronomia nova</em> in 1609. The third is in <em>Harmonices Mundi</em>{' '}
            (1619). Kepler had no explanation that we would accept. In the <em>Principia</em> (1687) Newton showed that all
            three belong to a pull towards the Sun that weakens as the inverse square.
          </p>
          <p>
            The second law is the conservation of angular momentum. In a short time Δt a planet moving at v
            <sub>⊥</sub> across the line to the Sun sweeps a thin triangle of area ½rv<sub>⊥</sub>Δt, and rv<sub>⊥</sub> is
            L/m. A force directed at the centre has no torque about it, so L is constant, and so is the rate of sweeping.
            Nothing here depends on how the force varies with distance. See also:{' '}
            <Link href="/classical-mechanics/rotation" className={LINK}>
              Rotation and Angular Momentum
            </Link>
            .
          </p>
          <p>
            An inverse-square pull gives a <em>conic section</em>, a curve you get by slicing a cone:
          </p>
          <p className={FORMULA}>
            r = p/(1 + e cos θ), &nbsp;&nbsp; p = L<sup>2</sup>/(GMm<sup>2</sup>), &nbsp;&nbsp; E = −GMm/2a
          </p>
          <p>
            The eccentricity e is below 1 for an ellipse, exactly 1 for a parabola and above 1 for a hyperbola, and it is
            decided by the sign of the energy. The energy depends only on the semi-major axis a, not on the shape, and so
            does the period: T<sup>2</sup> = 4π<sup>2</sup>a<sup>3</sup>/GM. To say where the planet is at a given time one solves{' '}
            <em>Kepler’s equation</em>, M = E − e sin E, where M grows steadily with time and E is an angle that locates the
            planet on its ellipse. It has no solution in terms of elementary functions and is solved by successive
            approximation.
          </p>
          <p>
            The Sun is not quite fixed: the two bodies circle their common centre of mass, and the exact third law has
            the sum of the masses, T<sup>2</sup> = 4π<sup>2</sup>a<sup>3</sup>/G(M + m). For Jupiter, a thousandth of the
            Sun’s mass, the difference shows in the third decimal place of the table. The same formula weighs double
            stars, where both masses count, and the stars around which planets have been found.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Getting to Mars"
          theme="orange"
          description={
            <p>
              Press Launch while the window is open, then go 60 days later and see what is waiting. In the second tab,
              change the side on which a spacecraft passes Jupiter and read off the speed it gains or loses.
            </p>
          }
        />
        <GettingToMars />
        <DeepDive title="One Formula for Every Manoeuvre" accentColor="orange">
          <p>
            Put the energy of an orbit, E = −GMm/2a, equal to ½mv<sup>2</sup> − GMm/r and solve for the speed. The result is called
            the <em>vis-viva</em> equation, and every number in the first tab follows from it:
          </p>
          <p className={FORMULA}>
            v<sup>2</sup> = GM(2/r − 1/a)
          </p>
          <p>
            Walter Hohmann described the transfer that bears his name in 1925. A burn changes the kinetic energy by the
            most, for a given change of speed, when it is made along the motion; and an ellipse that just touches both
            circles needs nothing but burns along the motion. For two burns between circles it is the cheapest route, and
            it is slow. (If the outer circle is more than about 12 times the size of the inner one, a route with three
            burns can be a little cheaper and is far slower.) The craft must also climb out of the Earth’s own gravity, and
            what a Δv costs in fuel is set by the logarithm in the rocket equation. See also:{' '}
            <Link href="/classical-mechanics/momentum-and-collisions" className={LINK}>
              Momentum and Collisions
            </Link>
            .
          </p>
          <p>
            The paradox of orbits is that speeding up makes you slower. A forward burn raises the far side of the orbit,
            and the craft arrives there moving more slowly than it set out; going from one circle to a larger one, it gains
            twice as much potential energy as the kinetic energy it loses. This is why catching a space station ahead of you begins with
            braking. The same sums put the geostationary ring, where a satellite turns once per sidereal day of{' '}
            {Math.round(SIDEREAL_DAY_S).toLocaleString('en-GB')} seconds and hangs over one place, at{' '}
            {geostationary.toLocaleString('en-GB')} km from the centre of the Earth, {(geostationary - equator).toLocaleString('en-GB')} km
            above the equator.
          </p>
          <p>
            A gravity assist is an elastic collision in which nothing touches. In the planet’s frame energy is conserved,
            so the speed far away is the same before and after, turned through an angle 2 arctan(GM/bv<sup>2</sup>) for a
            miss distance b. Adding the planet’s velocity back turns that rotation into a change of speed of at most twice the
            planet’s own. With three bodies there is no general formula, but there are five special places, the{' '}
            <em>Lagrange points</em>, where a light body can circle in step with two heavy ones; several observatories are
            kept near them. See also:{' '}
            <Link href="/classical-mechanics/chaos" className={LINK}>
              Chaos
            </Link>
            ,{' '}
            <Link href="/relativity" className={LINK}>
              Relativity
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            An orbit is a fall that keeps missing: at v = √(GM/r) the ground curves away as fast as the body drops, and at √2
            times that it leaves for good.
          </li>
          <li>
            The sign of the total energy decides the shape: negative for an ellipse, zero for a parabola, positive for a
            hyperbola.
          </li>
          <li>
            Kepler’s laws are an ellipse with the Sun at a focus, equal areas in equal times (conserved angular momentum), and
            T<sup>2</sup> ∝ a<sup>3</sup>, which weighs the body at the centre.
          </li>
          <li>
            Travelling between planets is a matter of small changes of energy at the right place and time, and a passing
            planet can supply some of them free.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
