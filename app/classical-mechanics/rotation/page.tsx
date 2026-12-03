import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PullInYourArms } from '@/components/Mechanics/Rotation/PullInYourArms';
import { RoundInACircle } from '@/components/Mechanics/Rotation/RoundInACircle';
import { TurningForce } from '@/components/Mechanics/Rotation/TurningForce';

export const metadata: Metadata = {
  title: 'Rotation and Angular Momentum | Classical Mechanics | MathAtlas',
  description:
    'Turning has its own force, its own mass and its own conserved quantity. Whirl a ball and cut the string, balance a lever, race shapes down a ramp, and pull in your arms to spin faster.',
};

const LINK = 'text-primary underline underline-offset-2';

const TWINS: { line: React.ReactNode; turning: React.ReactNode }[] = [
  { line: 'position x', turning: 'angle θ' },
  { line: 'velocity v', turning: 'angular velocity ω' },
  { line: 'acceleration a', turning: 'angular acceleration α' },
  { line: 'mass m', turning: 'moment of inertia I' },
  { line: 'force F = ma', turning: 'torque τ = Iα' },
  { line: 'momentum p = mv', turning: 'angular momentum L = Iω' },
  {
    line: (
      <>
        kinetic energy ½mv<sup>2</sup>
      </>
    ),
    turning: (
      <>
        kinetic energy ½Iω<sup>2</sup>
      </>
    ),
  },
  { line: 'work F × distance', turning: 'work τ × angle' },
  { line: 'power Fv', turning: 'power τω' },
];

export default function RotationPage() {
  return (
    <MechanicsPageLayout slug="rotation">
      <PageHeader title="Rotation and Angular Momentum" theme="orange">
        <p>
          Everything said so far about motion in a line has a twin for turning. Force becomes torque, mass becomes moment
          of inertia, and momentum becomes angular momentum.
        </p>
        <p>
          The twin of mass is the surprising one: it depends not just on how much stuff there is but on where it sits. Move
          the same mass further from the axis and it becomes much harder to spin.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Round in a Circle"
          theme="orange"
          description={
            <p>
              Shrink the time gap and watch Δv swing round to point at the centre, then cut the string and see which way
              the ball goes. The other tabs put a car, a vertical loop and a satellite in place of the string.
            </p>
          }
        />
        <RoundInACircle />
        <DeepDive title="Why Circular Motion Needs an Inward Force" accentColor="orange">
          <p>
            Velocity has a direction, and going round a circle changes it all the time, so a body circling at a perfectly
            steady speed is accelerating. In a short time Δt the radius turns through an angle vΔt/r, and the velocity,
            always at right angles to the radius, turns through the same angle. Its tip therefore moves a distance of
            about v × vΔt/r, at right angles to the velocity, towards the centre. Dividing by Δt gives
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            a = v<sup>2</sup>/r, &nbsp;&nbsp; F = mv<sup>2</sup>/r, &nbsp;&nbsp; both pointing at the centre
          </p>
          <p>
            In terms of the <em>angular velocity</em> ω, the angle turned per second in radians, v = ωr and a = ω
            <sup>2</sup>r. Christiaan Huygens found the v<sup>2</sup>/r law in 1659. Newton gave the inward force its name,{' '}
            <em>centripetal</em>, meaning centre-seeking, and the thing to remember about it is that it is not a new kind of
            force. It is a job that some ordinary force has to do: the tension of a string, the grip of tyres, the sideways
            part of a tilted road’s push, or gravity. On a flat bend friction can supply at most μmg, so the fastest safe
            speed is √(μgr). On a bend banked at θ the road’s own push does the whole job at v = √(rg tan θ). At the top of a
            vertical circle the weight helps, the tension is m(v<sup>2</sup>/r − g), and below √(gr) the string goes slack. For
            a satellite, GMm/r<sup>2</sup> = mv<sup>2</sup>/r gives v = √(GM/r).
          </p>
          <p>
            Because the inward force is always at right angles to the velocity it does no work, and the speed does not
            change. And because it is the only thing bending the path, taking it away leaves the body to carry straight on.
            Nothing pushes outward on the ball or the car as seen from the ground. If you describe the motion from a frame
            that turns with the ball, where the ball sits still although the string is pulling it, you have to add an outward{' '}
            <em>centrifugal force</em> to balance the books. It belongs to the rotating description. See also:{' '}
            <Link href="/classical-mechanics/moving-frames" className={LINK}>
              Moving and Spinning Frames
            </Link>{' '}
            and, for acceleration along any curve,{' '}
            <Link href="/vector-calculus/curves-and-motion" className={LINK}>
              Curves and Motion
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Turning Force"
          theme="orange"
          description={
            <p>
              Drag the weights and the pivot until the beam balances, and compare force × distance on the two sides. Then
              slide the masses out along the rod, and race five shapes down the ramp.
            </p>
          }
        />
        <TurningForce />
        <DeepDive title="Torque, Moment of Inertia and the Table of Twins" accentColor="orange">
          <p>
            The turning effect of a force about a pivot is its <em>torque</em>, τ = rF sin θ: the distance from the pivot times
            the part of the force at right angles to the arm, or equally the whole force times the distance from the pivot to
            the line it acts along. As a vector, <strong>τ</strong> = <strong>r</strong> × <strong>F</strong>, pointing along
            the axis it would turn the body about. See also:{' '}
            <Link href="/vector-calculus/vectors-in-space" className={LINK}>
              Vectors in Space
            </Link>
            . A body at rest stays balanced when its torques add to zero. Archimedes proved the law of the lever in the 3rd
            century BC; the boast that goes with it, “give me a place to stand and I will move the Earth”, comes from a much
            later report by Pappus.
          </p>
          <p>
            For a rigid body made of pieces of mass m at distances r from a fixed axis, Newton’s law for each piece is F = mrα
            along its circle. Multiply by r and add over all the pieces: the internal forces cancel, and
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            τ = Iα, &nbsp;&nbsp; I = Σmr<sup>2</sup>
          </p>
          <p>
            The <em>moment of inertia</em> I depends on the axis. In calculus I = ∫ r<sup>2</sup> dm, which gives MR<sup>2</sup>{' '}
            for a hoop, ½MR<sup>2</sup> for a disc, ⅖MR<sup>2</sup> for a solid sphere, ⅔MR<sup>2</sup> for a hollow one, and ML
            <sup>2</sup>/12 or ML<sup>2</sup>/3 for a rod about its centre or its end. Moving the axis a distance d away from
            the centre of mass, keeping it parallel, always adds Md<sup>2</sup>. A tightrope walker carries a long pole for
            exactly this reason: it raises their moment of inertia enormously, so the same small tipping torque turns them
            more slowly and leaves time to correct it.
          </p>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[340px] text-left text-sm">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-6 font-normal">In a line</th>
                  <th className="py-1 font-normal">Turning about a fixed axis</th>
                </tr>
              </thead>
              <tbody>
                {TWINS.map((twin, i) => (
                  <tr key={i} className="border-t border-border/50">
                    <td className="py-1 pr-6">{twin.line}</td>
                    <td className="py-1">{twin.turning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            A body rolling without slipping has v = ωR, so its kinetic energy ½mv<sup>2</sup> + ½Iω<sup>2</sup> is ½(1 + β)mv
            <sup>2</sup>, where β = I/MR<sup>2</sup> is a pure number that records only the shape. Setting that equal to the
            potential energy lost gives an acceleration of g sin θ/(1 + β) down a slope of angle θ, with no mass and no radius in
            it. Friction is what makes the body turn, and it does no work, because the point of contact is momentarily at
            rest. It must be there, though: rolling a hoop needs a friction coefficient of at least ½ tan θ, and on a
            steeper or more slippery ramp than that it skids.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Pull In Your Arms"
          theme="orange"
          description={
            <p>
              Drag the skater’s weights inward and watch I and ω change while their product does not. Then pull a puck
              through a hole, flip a spinning wheel, and collapse a star.
            </p>
          }
        />
        <PullInYourArms />
        <DeepDive title="The Conserved Quantity of Turning" accentColor="orange">
          <p>
            The <em>angular momentum</em> of a particle about a point is <strong>L</strong> = <strong>r</strong> ×{' '}
            <strong>p</strong>: for a puck circling at speed v it has size mvr. For a rigid body turning about a fixed axis the
            pieces add up to Iω along that axis. Differentiating <strong>r</strong> × <strong>p</strong> gives{' '}
            <strong>r</strong> × <strong>F</strong>, so torque is the rate of change of angular momentum,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            <strong>τ</strong> = d<strong>L</strong>/dt
          </p>
          <p>
            and with no torque from outside, <strong>L</strong> is constant. Forces between the parts of a system cannot change
            it when they act in opposite pairs along the line joining the parts. The skater’s muscles and the pull on the
            string are of that kind, which is why they can change the spin, and the energy, without changing L. With L fixed
            the kinetic energy is L<sup>2</sup>/2I, so it has to rise as I falls, and the inward pull does the work. A force
            that always points at one centre leaves L alone even when it comes from outside, and the rate at which the line
            to the centre sweeps out area is L/2m: Kepler’s second law. See also:{' '}
            <Link href="/classical-mechanics/gravity-and-orbits" className={LINK}>
              Gravity and Orbits
            </Link>
            .
          </p>
          <p>
            Constant means constant in size <em>and</em> direction. That is why an orbit stays in one plane, why a spinning
            bullet or rugby ball flies true, and why the Earth’s axis keeps pointing near the Pole Star as the Earth goes
            round the Sun. (The Sun and Moon do exert a small torque on the Earth’s bulging equator, and the axis drifts
            round a circle in about 26,000 years.) A torque at right angles to <strong>L</strong> changes its direction rather
            than its size, and this makes a gyroscope circle instead of falling. See also:{' '}
            <Link href="/classical-mechanics/spinning-bodies" className={LINK}>
              Spinning Bodies
            </Link>
            .
          </p>
          <p>
            For a body that can change shape, L = Iω does not make ω = 0 the only motion with L = 0. A falling cat turns over
            with no angular momentum at any instant, and an astronaut can do the same. What L = 0 rules out is a rigid body
            turning by itself. Behind the conservation law is a symmetry: the laws of motion do not prefer any direction in
            space. See also:{' '}
            <Link href="/classical-mechanics/symmetry-and-conservation" className={LINK}>
              Symmetry and Conservation
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            Going round a circle at steady speed is accelerating towards the centre at v<sup>2</sup>/r, and some ordinary
            force must supply mv<sup>2</sup>/r inward; take it away and the body carries straight on.
          </li>
          <li>
            Torque is distance times the part of the force across the arm, rF sin θ, and a body balances when its torques add
            to zero.
          </li>
          <li>
            Moment of inertia, Σmr<sup>2</sup>, depends on where the mass sits; τ = Iα is the second law for turning, and
            rolling bodies race according to shape alone.
          </li>
          <li>
            With no torque from outside, angular momentum Iω (or mvr) keeps its size and its direction, so pulling mass inward
            speeds up the spin and costs work.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
