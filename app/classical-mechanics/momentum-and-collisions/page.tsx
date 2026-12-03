import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CrashingCarts } from '@/components/Mechanics/Momentum/CrashingCarts';
import { ThePointThatDoesNotNotice } from '@/components/Mechanics/Momentum/ThePointThatDoesNotNotice';
import { ThrowingMassAway } from '@/components/Mechanics/Momentum/ThrowingMassAway';

export const metadata: Metadata = {
  title: 'Momentum and Collisions | Classical Mechanics | MathAtlas',
  description:
    'In every collision something is handed over and nothing is lost. Crash carts together and watch the total momentum stay put, follow the centre of mass through collisions and explosions, and fly a rocket by throwing mass away.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function MomentumAndCollisionsPage() {
  return (
    <MechanicsPageLayout slug="momentum-and-collisions">
      <PageHeader title="Momentum and Collisions" theme="orange">
        <p>
          When two things collide, the forces between them are huge, brief and impossible to follow. It does not matter.
          Whatever one object loses the other gains, and a single sum, mass times velocity added over everything, comes
          out the same after as before.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Crashing Carts"
          theme="orange"
          description={
            <p>
              Drag a cart sideways to flick it, and watch the green total as they collide. Then change the bounciness
              and see which quantity survives, and which turns red.
            </p>
          }
        />
        <CrashingCarts />
        <DeepDive title="Momentum, Impulse and the Coefficient of Restitution" accentColor="orange">
          <p>
            The <em>momentum</em> of a body is its mass times its velocity, <strong>p</strong> = m<strong>v</strong>: a
            vector, with a direction, so that on a line rightward and leftward momenta have opposite signs and can add
            up to nothing. Newton’s second law says that a net force is the rate at which momentum changes,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            <strong>F</strong> = Δ<strong>p</strong> / Δt, &nbsp;&nbsp; or in calculus &nbsp;&nbsp; <strong>F</strong> = d
            <strong>p</strong>/dt
          </p>
          <p>
            which for a constant mass is <strong>F</strong> = m<strong>a</strong>. Turned round, Δ<strong>p</strong> ={' '}
            <strong>F</strong>Δt for a steady force, and for a varying one Δ<strong>p</strong> is the area under the
            force–time graph, ∫ <strong>F</strong> dt. That area is called the <em>impulse</em>, in newton-seconds. The
            change in momentum is fixed by the speeds before and after, so anything that lengthens the contact must
            lower the force: crumple zones, airbags, bent knees on landing. Conservation is the third law added up. At
            every instant the force on cart 2 is equal and opposite to the force on cart 1, so the two areas are equal
            and opposite, and what one gains the other loses. With no outside force the total of any number of bodies
            never changes, however complicated the forces between them. See also:{' '}
            <Link href="/classical-mechanics/force-and-newtons-laws" className={LINK}>
              Force and Newton’s Laws
            </Link>
            .
          </p>
          <p>
            Momentum alone does not settle what happens, because there are two final velocities and one equation. The
            second fact is how bouncy the contact is. Newton found by experiment that, for given materials, two bodies
            separate at a fixed fraction e of the speed at which they approached, the <em>coefficient of restitution</em>:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            v<sub>2</sub> − v<sub>1</sub> = e (u<sub>1</sub> − u<sub>2</sub>), &nbsp;&nbsp; m<sub>1</sub>v<sub>1</sub> + m
            <sub>2</sub>v<sub>2</sub> = m<sub>1</sub>u<sub>1</sub> + m<sub>2</sub>u<sub>2</sub>
          </p>
          <p>
            Solving the pair gives the velocities the demo prints in teal. With e = 1 the collision is <em>elastic</em>{' '}
            and kinetic energy is conserved as well; with e = 0 the bodies move off together and it is <em>perfectly
            inelastic</em>. In general the kinetic energy that turns into heat and deformation is ½μ(1 − e
            <sup>2</sup>)(u<sub>1</sub> − u<sub>2</sub>)<sup>2</sup>, where μ = m<sub>1</sub>m<sub>2</sub>/(m
            <sub>1</sub> + m<sub>2</sub>). It is a good approximation and not a law of nature: for real materials e falls
            as the impact speed rises. The stiff-spring contact in the demo is also a model, chosen so that e comes out
            as set. See also:{' '}
            <Link href="/classical-mechanics/work-and-energy" className={LINK}>
              Work and Energy
            </Link>
            .
          </p>
          <p>
            René Descartes held that the total “quantity of motion” in the world is constant, but counted it without
            direction, size times speed, and so got most of his rules of collision wrong. In 1668 the Royal Society asked
            for the true rules, and John Wallis, Christopher Wren and Christiaan Huygens each answered, in 1668 and 1669:
            Wallis for bodies that do not rebound, Wren and Huygens for those that rebound perfectly. Newton drew on
            their work in the <em>Principia</em> of 1687, and gave “quantity of motion” its direction.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Point That Does Not Notice"
          theme="orange"
          description={
            <p>
              Watch the green marker go straight through the collision, then ride along with it. In the other tabs,
              flick a puck into another, burst a firework and throw a wrench, and find the one point with a simple path.
            </p>
          }
        />
        <ThePointThatDoesNotNotice />
        <DeepDive title="Why the Centre of Mass Moves So Simply" accentColor="orange">
          <p>
            The <em>centre of mass</em> of some bodies is the average of their positions, each counted in proportion to
            its mass: <strong>R</strong> = (m<sub>1</sub>
            <strong>r</strong>
            <sub>1</sub> + m<sub>2</sub>
            <strong>r</strong>
            <sub>2</sub> + …)/M, with M the total mass. Its velocity is the total momentum divided by M. Now add up the
            second law over every body. Each internal force, the push of one part on another, appears twice with
            opposite signs and cancels, and only forces from outside are left:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            M <strong>a</strong>
            <sub>cm</sub> = <strong>F</strong>
            <sub>external</sub>
          </p>
          <p>
            The whole system, however it spins, breaks up or collides with itself, has a centre of mass that moves like
            a single particle of mass M. With no outside force it goes in a straight line at constant speed. Under
            gravity near the ground every part is pulled in proportion to its mass, and the centre of mass follows a
            projectile’s parabola, burst or no burst, until something else pushes: the ground, or the air.
          </p>
          <p>
            Seen from the centre of mass the total momentum is zero, so two bodies always have equal and opposite
            momenta, before and after. In one dimension that leaves a collision nothing to do but reverse each velocity
            and multiply it by e. All the kinetic energy that a collision could possibly use up is the energy in this
            frame, ½μv<sub>rel</sub>
            <sup>2</sup>; the rest, ½MV<sup>2</sup>, belongs to the motion of the whole and cannot be spent. That is why
            particle colliders send two equal beams at each other head-on: the laboratory is then the centre-of-mass frame,
            and all of the energy is available to make new particles. (At those speeds the formulas are Einstein’s, but
            the argument is the same.) See also:{' '}
            <Link href="/particle-physics" className={LINK}>
              Particle Physics
            </Link>
            . Two bodies acting only on each other can also be replaced by one, with the <em>reduced mass</em> μ and the
            separation as its position, which is how the two-body problem of orbits is solved. See also:{' '}
            <Link href="/classical-mechanics/gravity-and-orbits" className={LINK}>
              Gravity and Orbits
            </Link>
            .
          </p>
          <p>
            The right-angle rule is Pythagoras. For equal masses with one at rest, dividing the conservation of momentum
            by m gives <strong>u</strong> = <strong>v</strong>
            <sub>1</sub> + <strong>v</strong>
            <sub>2</sub>, so the three velocities form a triangle. Conservation of kinetic energy, with the ½m divided
            out, gives u<sup>2</sup> = v<sub>1</sub>
            <sup>2</sup> + v<sub>2</sub>
            <sup>2</sup>, so the triangle has a right angle between <strong>v</strong>
            <sub>1</sub> and <strong>v</strong>
            <sub>2</sub>. A head-on hit is the exception: one of the two velocities is then zero. On a real snooker table
            the balls also roll, and the angle between their paths changes soon after the hit as rolling takes over from
            sliding.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Throwing Mass Away"
          theme="orange"
          description={
            <p>
              Throw the balls one at a time and compare each kick with the last. Then fly the rocket, add stages, launch
              it against gravity, and in the last tab drag the point along the curve to see what speed costs.
            </p>
          }
        />
        <ThrowingMassAway />
        <DeepDive title="The Rocket Equation" accentColor="orange">
          <p>
            Let a rocket of mass m, moving at speed v in empty space, throw out a little mass Δm at speed v<sub>e</sub>{' '}
            backwards relative to itself. Seen by someone moving along at speed v, the rocket was at rest and the total
            momentum is zero. Afterwards the exhaust has momentum −Δm·v<sub>e</sub> and the rocket has very nearly +m·Δv,
            so Δv = v<sub>e</sub> Δm/m. Each parcel of propellant adds speed in proportion to the fraction of the
            remaining mass that it is. Adding up the fractions as the mass falls from m<sub>0</sub> to m<sub>f</sub> is
            the integral of 1/m, which is a logarithm:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            Δv = v<sub>e</sub> ln(m<sub>0</sub>/m<sub>f</sub>)
          </p>
          <p>
            The burn rate does not appear: fast or slow, the same propellant gives the same Δv in free space. What the
            burn rate decides is the <em>thrust</em>, burn rate × v<sub>e</sub>. On a vertical launch thrust must exceed
            weight before the rocket leaves the pad, and gravity takes back g for every second of burning, so a slow burn
            wastes speed. Engineers often quote the exhaust speed as a <em>specific impulse</em>, v<sub>e</sub>/g in
            seconds: 4.4 km/s is about 450 s. Turned round, the equation says m<sub>0</sub>/m<sub>f</sub> = e
            <sup>Δv/v<sub>e</sub></sup>: the mass ratio grows exponentially with the speed required. At 4.4 km/s, the
            roughly 9.4 km/s needed for low Earth orbit, losses included, means e<sup>9.4/4.4</sup> ≈ 8.5, with about 88%
            of the rocket propellant. Tanks, engines and payload must fit in the other 12%. Staging eases the squeeze by
            dropping empty tanks and spent engines, so that the later propellant does not have to push them.
          </p>
          <p>
            Konstantin Tsiolkovsky published the equation in 1903, in an article arguing that rockets could reach space.
            Robert Goddard flew the first liquid-fuelled rocket in Massachusetts in 1926. In January 1920 an editorial in
            the <em>New York Times</em> had mocked Goddard for supposing that a rocket could work in a vacuum, where with
            nothing to push against. The newspaper printed a correction in July 1969, with Apollo 11 on
            its way to the Moon. The mistake is a natural one, but a rocket never pushed against the air: it pushes on its
            own exhaust, and the exhaust pushes back.
          </p>
          <p>
            The same books balance in any recoil. A gun of mass M firing a bullet of mass m at speed v kicks back at
            mv/M. A garden hose throwing out water at a rate of 0.5 kg/s and 10 m/s is pushed back with 0.5 × 10 = 5 N,
            which is why it writhes when let go. In every case the total momentum, thrower plus thrown, is what it was
            before.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            Momentum is mass times velocity, with direction; when no outside force acts, the total is the same before and
            after any collision, however bouncy.
          </li>
          <li>
            Impulse, the area under the force–time graph, is the change in momentum: a longer contact means a smaller
            peak force. Kinetic energy survives only a perfectly elastic collision.
          </li>
          <li>
            The centre of mass moves as if all the mass were there and only outside forces acted; seen from it, every
            collision on a line reverses the velocities and multiplies them by the bounciness.
          </li>
          <li>
            A rocket moves by throwing mass backwards, and gains v<sub>e</sub> ln(m<sub>0</sub>/m<sub>f</sub>): speed
            grows only with the logarithm of the mass ratio.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
