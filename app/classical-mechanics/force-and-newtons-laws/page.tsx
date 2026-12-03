import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PushAndCoast } from '@/components/Mechanics/Newton/PushAndCoast';
import { ForcesOnARamp } from '@/components/Mechanics/Newton/ForcesOnARamp';
import { PairsOfForces } from '@/components/Mechanics/Newton/PairsOfForces';

export const metadata: Metadata = {
  title: 'Force and Newton’s Laws | Classical Mechanics | MathAtlas',
  description:
    'Forces do not cause motion; they change it. Push a puck and watch it coast for ever without friction, tilt a ramp until a block slips at the predicted angle, time an Atwood machine, and see why equal and opposite forces never cancel.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function ForceAndNewtonsLawsPage() {
  return (
    <MechanicsPageLayout slug="force-and-newtons-laws">
      <PageHeader title="Force and Newton’s Laws" theme="orange">
        <p>
          For two thousand years people believed that things move only while something pushes them. Newton’s laws say
          the opposite: left alone, a moving thing keeps moving for ever, and a force is what <em>changes</em> motion.
        </p>
        <p>
          Three short statements, published in 1687, account for everything that moves at everyday speeds, and each
          demo below lets you check one of them by measurement.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Push and Coast"
          theme="orange"
          description={
            <p>
              Hold the pointer beside the puck to push it, then let go and watch the velocity. Switch the surface from
              the air table to carpet and push again; then open “Find the sticking point” and raise the push slowly.
            </p>
          }
        />
        <PushAndCoast />
        <DeepDive title="The Three Laws, and What a Force Is" accentColor="orange">
          <p>
            Newton stated the laws at the start of the <em>Principia</em> (1687). In Andrew Motte’s translation of
            1729: “Every body perseveres in its state of rest, or of uniform motion in a right line, unless it is
            compelled to change that state by forces impressed thereon.” “The alteration of motion is ever
            proportional to the motive force impressed; and is made in the direction of the right line in which that
            force is impressed.” “To every action there is always opposed an equal reaction: or the mutual actions of
            two bodies upon each other are always equal, and directed to contrary parts.”
          </p>
          <p>
            In modern form: with no net force, velocity is constant; the net force on a body equals its mass times
            its acceleration,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            <strong>F</strong>
            <sub>net</sub> = m<strong>a</strong>;
          </p>
          <p>
            and if A pushes B with a force <strong>F</strong>, then B pushes A with −<strong>F</strong>. The first law
            was not new with Newton. Galileo argued that a ball on a smooth level surface would roll on without
            stopping, and Descartes stated that undisturbed motion continues in a straight line. The first law also
            says where the other two apply: in a frame of reference that is not itself accelerating, called an
            inertial frame. See also:{' '}
            <Link href="/classical-mechanics/moving-frames" className={LINK}>
              Moving and Spinning Frames
            </Link>
            .
          </p>
          <p>
            Mass and weight are different things. Mass, in kilograms, measures how hard a body is to accelerate: it is
            the m in the second law, and it is the same everywhere. Weight is the force of gravity on the body, in
            newtons: mass times g, about 9.81 newtons for each kilogram at the Earth’s surface. On the Moon your mass
            is unchanged and your weight is about one sixth. The newton is defined by the second law: one newton
            gives one kilogram an acceleration of one metre per second every second, so 1 N = 1 kg·m/s<sup>2</sup>.
          </p>
          <p>
            Friction is a different kind of law. Guillaume Amontons (1699) and Charles-Augustin de Coulomb (1785)
            found by experiment that the friction between dry surfaces is roughly proportional to the force pressing
            them together, f ≤ μ<sub>s</sub>N at rest and f = μ<sub>k</sub>N while sliding, and roughly independent of
            the area of contact and of the sliding speed. This is a good rule of thumb about surfaces, not a
            fundamental law, and the coefficients are measured, not derived. It is friction that made the old belief
            so natural: in a world where it is always present, things really do stop when you stop pushing.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Forces on a Ramp"
          theme="orange"
          description={
            <p>
              Drag the top of the ramp to tilt it and watch friction grow until the block slips, then compare the
              slipping angle and the time down with the predictions. The other two tabs join two bodies with a string:
              release them and compare the tension with the weights.
            </p>
          }
        />
        <ForcesOnARamp />
        <DeepDive title="Free-Body Diagrams" accentColor="orange">
          <p>
            Every problem in this lesson is solved the same way. Choose <em>one</em> body. Draw every force that acts{' '}
            <em>on</em> it, and nothing else: not the forces it exerts on other things, and not “the force of its
            motion”, which does not exist. Add the forces as vectors and set the sum equal to m<strong>a</strong>. For
            the block on the ramp there are three forces: its weight mg straight down, the normal force N
            perpendicular to the surface, and friction f along it. Resolving along the slope and perpendicular to it,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            N − mg cos θ = 0, &nbsp;&nbsp; mg sin θ − f = ma.
          </p>
          <p>
            So the normal force is mg cos θ, not mg. It is whatever the surface must supply to stop the block sinking
            into it, and it changes with the tilt (and in a lift, with the acceleration). At rest, f = mg sin θ, which
            is possible only while mg sin θ ≤ μ<sub>s</sub> mg cos θ: the block slips when tan θ exceeds μ<sub>s</sub>
            . Sliding, f = μ<sub>k</sub> mg cos θ and a = g(sin θ − μ<sub>k</sub> cos θ). The mass cancels from both
            results. Friction opposes the sliding of one surface over the other, not motion as such: it is friction,
            pointing forwards, that lets you walk and sets a car moving.
          </p>
          <p>
            The choice of axes is yours. Horizontal and vertical axes give the same net force and the same
            acceleration, but then N and f each appear in both equations and the algebra is longer. Axes along and
            across the direction of the acceleration keep one equation equal to zero.
          </p>
          <p>
            A string that has no mass pulls with the same tension T at both ends: if the two ends pulled differently, a
            piece of string with zero mass would have a net force on it and an infinite acceleration. For two masses
            over a light, frictionless pulley, the second law for each body gives m<sub>1</sub>g − T = m<sub>1</sub>a
            and T − m<sub>2</sub>g = m<sub>2</sub>a, so
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            a = g (m<sub>1</sub> − m<sub>2</sub>) / (m<sub>1</sub> + m<sub>2</sub>), &nbsp;&nbsp; T = 2m<sub>1</sub>m
            <sub>2</sub>g / (m<sub>1</sub> + m<sub>2</sub>).
          </p>
          <p>
            George Atwood described this machine in 1784. With nearly equal masses the acceleration is a small, known
            fraction of g, and the motion is slow enough to time with the clocks of the day, which let him test the
            laws of uniformly accelerated motion directly.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Pairs of Forces"
          theme="orange"
          description={
            <p>
              Let the skaters push apart and compare the two forces with the two speeds. Then work through the other
              tabs: change what is circled around the horse and cart, push the blocks from the other end, and cut the
              cable of the lift.
            </p>
          }
        />
        <PairsOfForces />
        <DeepDive title="What Counts as a Pair" accentColor="orange">
          <p>
            A third-law pair is the two halves of one interaction. The two forces are of the same kind (both
            gravitational, or both contact forces), the same size, opposite in direction, and they act on{' '}
            <em>different</em> bodies: A on B, and B on A. Because they act on different bodies they never appear on
            the same free-body diagram, so they can never cancel each other.
          </p>
          <p>
            A book resting on a table has two forces on it, its weight and the table’s normal force, and they are
            equal and opposite. They are <em>not</em> a third-law pair. They act on the same body, they are of
            different kinds, and they are equal only because the book is not accelerating (second law); in a lift
            that is speeding up they differ. The partner of the book’s weight is the book’s gravitational pull on the
            Earth. The partner of the table’s push on the book is the book’s push on the table.
          </p>
          <p>
            The third law is conservation of momentum in disguise. Momentum is mass times velocity, and a force acting
            for a time changes it by force × time. If the forces on two bodies are equal and opposite at every
            instant, whatever momentum one gains the other loses, and the total never changes: the skaters start with
            none and end with none. See also:{' '}
            <Link href="/classical-mechanics/momentum-and-collisions" className={LINK}>
              Momentum and Collisions
            </Link>
            .
          </p>
          <p>
            A rocket does not push against the air; it works best where there is none. The engine pushes exhaust gas
            backwards and the gas pushes the rocket forwards, a pair of forces between the rocket and its own exhaust.
            And an astronaut in orbit is not beyond gravity. By the inverse-square law, at 400 km up the pull is (6371
            / 6771)<sup>2</sup> ≈ 89% of its surface value. The astronaut is weightless in the sense that scales
            would read zero, because the scales are falling too.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>With no net force, velocity does not change; things slow down because friction is a force, not because a push runs out.</li>
          <li>
            The net force on a body equals its mass times its acceleration, <strong>F</strong> = m<strong>a</strong>:
            draw one body, add every force on it, and nothing else.
          </li>
          <li>
            Static friction and the normal force take whatever value the situation needs, up to a limit; a block on a
            ramp slips when tan θ exceeds μ<sub>s</sub>, whatever its mass.
          </li>
          <li>Forces come in equal and opposite pairs that act on different bodies, so they never cancel each other.</li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
