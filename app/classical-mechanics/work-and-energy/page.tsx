import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BuildATrack } from '@/components/Mechanics/Energy/BuildATrack';
import { ForceTimesDistance } from '@/components/Mechanics/Energy/ForceTimesDistance';
import { ReadingTheHill } from '@/components/Mechanics/Energy/ReadingTheHill';

export const metadata: Metadata = {
  title: 'Work and Energy | Classical Mechanics | MathAtlas',
  description:
    'Energy is the number that stays the same while a motion changes. Shape a roller-coaster and watch kinetic and potential energy trade places, measure work as the area under a force graph, and read a whole motion off the shape of a potential-energy curve.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function WorkAndEnergyPage() {
  return (
    <MechanicsPageLayout slug="work-and-energy">
      <PageHeader title="Work and Energy" theme="orange">
        <p>
          Follow any motion and one number refuses to change. It moves between forms, from speed to height to the
          stretch of a spring to warmth, and the total stays put. That number is energy.
        </p>
        <p>
          Knowing it lets you answer questions about a motion without following the motion at all: how fast at the
          bottom, how high on the far side, whether it gets over the hill.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Build a Track"
          theme="orange"
          description={
            <p>
              Watch the bars trade places while the green total stays level, then drag the open circles to reshape the
              track and drag the cart to a new starting height. Turn the friction up and see where the energy goes.
            </p>
          }
        />
        <BuildATrack />
        <DeepDive title="Kinetic, Potential, and a Total That Stays Put" accentColor="orange">
          <p>
            A body of mass m moving at speed v has <em>kinetic energy</em> ½mv<sup>2</sup>. Raised a height h near the
            ground it has <em>gravitational potential energy</em> mgh, measured from whatever level you choose to call
            zero. On a frictionless track the sum of the two never changes. The track itself pushes on the cart, but
            always at right angles to the motion, and a force at right angles to the motion transfers no energy. So
            ½mv<sup>2</sup> = mgΔh after a drop of Δh from rest, and the mass cancels:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">v = √(2gΔh)</p>
          <p>
            The shape of the track between does not appear, which is why the cart climbs to exactly its release height
            on any hill and can never cross a taller one. Moving the zero of potential energy adds the same amount to
            every reading and changes nothing that happens: only differences in potential energy matter. Energy is
            measured in joules. One joule is one newton acting through one metre, 1 J = 1 kg·m<sup>2</sup>/s
            <sup>2</sup>, about what it takes to lift an apple a metre.
          </p>
          <p>
            Mechanical energy, kinetic plus potential, is conserved only when the forces doing work are{' '}
            <em>conservative</em> ones such as gravity or an ideal spring, which give back everything they take.
            Friction does not: it turns mechanical energy into heat, and the total is conserved only when the heat is
            counted too. The push of the track, although it does no work, is what you feel. At the bottom of a dip of
            radius r it is m(g + v<sup>2</sup>/r), more than the weight; over a crest it is m(g − v<sup>2</sup>/r),
            and if that turns negative a cart merely resting on the rails leaves them. For the same reason a cart
            released from rest completes a vertical loop of radius r only from a height of at least 2.5r above its
            lowest point.
          </p>
          <p>
            The idea took two centuries to settle. In 1686 Gottfried Leibniz argued that the true measure of motion
            was a quantity he called <em>vis viva</em>, “living force”, mv<sup>2</sup>, and not the mv favoured by the
            followers of Descartes. Émilie du Châtelet defended and explained it in her <em>Institutions de physique</em>{' '}
            of 1740, pointing to experiments in which balls dropped into soft clay made dents in proportion to the
            square of their speed. What was missing was the fate of <em>vis viva</em> when things stop. In the 1840s
            James Joule let a falling weight turn a paddle-wheel in a tub of water and measured the tiny rise in
            temperature: a fixed amount of mechanical work always made the same amount of heat. In the same decade
            Julius Robert Mayer, Joule and Hermann von Helmholtz each stated the general law, that energy changes its
            form and is never created or destroyed. Both mv and mv<sup>2</sup> turned out to matter. See also:{' '}
            <Link href="/classical-mechanics/momentum-and-collisions" className={LINK}>
              Momentum and Collisions
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Force Times Distance"
          theme="orange"
          description={
            <p>
              Draw a force on the graph and compare the shaded area with the kinetic energy the crate gains; then tilt
              the push to 90°. The other tabs store work in a spring, trade force for distance with a ramp and
              pulleys, and time a climb up the stairs.
            </p>
          }
        />
        <ForceTimesDistance />
        <DeepDive title="Why Force Times Distance Is the Right Quantity" accentColor="orange">
          <p>
            The <em>work</em> done by a force is the force along the motion times the distance moved, W = Fd cos θ for
            a steady force at angle θ to the motion. When the force varies, the work is the area under the graph of
            force against distance; in calculus, W = ∫ F dx. A force at right angles to the motion does no work
            however large it is, which is why the pull of a string never speeds up a ball whirled in a circle.
          </p>
          <p>
            Work matters because of what it equals. Newton’s second law says F = ma, and acceleration is the rate of
            change of velocity, so over a small step dx
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            F dx = m (dv/dt) dx = m v dv, &nbsp;&nbsp; and adding up the steps: &nbsp;&nbsp; W = ½mv<sup>2</sup> − ½mv
            <sub>0</sub>
            <sup>2</sup>
          </p>
          <p>
            That is the <em>work–energy theorem</em>: the net work done on a body equals the change in its kinetic
            energy. It is the second law added up over distance. See also:{' '}
            <Link href="/classical-mechanics/force-and-newtons-laws" className={LINK}>
              Force and Newton’s Laws
            </Link>
            . For some forces the work between two places is the same along every path. Those are the conservative
            forces, and for them the work done against the force can be recorded as <em>potential energy</em>, stored
            work that comes back in full. Lifting against gravity stores mgh. Compressing a spring of stiffness k by x
            takes a force that grows as kx, so the work is the area of a triangle, ½kx<sup>2</sup>; released against a
            ball, ½kx<sup>2</sup> = ½mv<sup>2</sup> gives a launch speed of √(k/m)·x. Robert Hooke published the
            spring’s law in 1678 as <em>ut tensio, sic vis</em>: as the extension, so the force.
          </p>
          <p>
            A ramp, a lever or a set of pulleys cannot reduce the work of a job. Each one lets a smaller force act
            through a longer distance, and the product stays the same, apart from the extra that friction takes.{' '}
            <em>Power</em> is how fast work is done, P = W/t, which for a steady force is P = Fv. Its unit is the
            watt, one joule per second, named after James Watt. To sell steam engines Watt needed to say how many
            horses each would replace, and he set the horsepower at 33,000 foot-pounds of work per minute, about
            745.7 W. A person can keep up something of the order of 100 to 200 W.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Reading the Hill"
          theme="orange"
          description={
            <p>
              Drag the green energy line up and down and watch where the particle is allowed to go. Raise it past the
              top of the barrier, then try the pendulum and the Earth.
            </p>
          }
        />
        <ReadingTheHill />
        <DeepDive title="Everything the Curve Tells You" accentColor="orange">
          <p>
            Plot the potential energy U against position and draw a level line at the total energy E. Kinetic energy
            cannot be negative, so the particle can only be where E ≥ U; the gap E − U is its kinetic energy, which
            fixes its speed at every point; and where the line meets the curve the speed is zero and the particle
            turns round. The force is read off as well. Potential energy is stored work, so the force is the rate at
            which U falls with distance:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">F = −dU/dx</p>
          <p>
            The force points downhill and is strongest where the curve is steepest. Where the curve is level there is
            no force, and the particle can sit still: an <em>equilibrium</em>. At the bottom of a valley (curvature U″
            positive) a small push is answered by a force pointing back, and the equilibrium is stable. On a hilltop
            (U″ negative) the smallest push grows, and it is unstable. Close to the bottom of any smooth valley the
            curve is nearly a parabola, U ≈ U<sub>0</sub> + ½k(x − x<sub>0</sub>)<sup>2</sup> with k = U″, and a
            parabola gives oscillations whose period, 2π√(m/k), does not depend on their size. See also:{' '}
            <Link href="/classical-mechanics/oscillations" className={LINK}>
              Oscillations and Resonance
            </Link>
            . Further up, the period is the time to cross the well and return, T = 2 ∫ dx / √(2(E − U)/m) between the
            turning points, which is how the demo computes it. It becomes very long when E is just above or just
            below a barrier top, because the particle spends its time crawling over the summit.
          </p>
          <p>
            Motion confined between two turning points is <em>bound</em>; motion that can run off to a great distance
            is <em>unbound</em>, and the lowest energy at which that happens is the escape energy. For a mass m at the
            surface of a planet of mass M and radius R the well is GMm/R deep, so escape needs ½mv<sup>2</sup> =
            GMm/R, a speed of √(2GM/R) whatever the mass: about 11.2 km/s for the Earth, ignoring the air. The
            pendulum’s curve, U = mgl(1 − cos θ), has a barrier of height 2mgl; below it the pendulum swings, above it
            the pendulum goes round and round.
          </p>
          <p>
            The diagram answers everything here because there is one coordinate: at each place energy conservation
            leaves only one possible speed. With more coordinates energy alone is not enough, though a second
            conserved quantity can sometimes bring the problem back to one. A planet’s angular momentum does exactly
            that, turning its orbit into motion in an <em>effective potential</em>. See also:{' '}
            <Link href="/classical-mechanics/gravity-and-orbits" className={LINK}>
              Gravity and Orbits
            </Link>
            . The same picture is drawn in quantum mechanics, with one famous difference: a quantum particle has some
            chance of appearing on the far side of a barrier that its energy does not let it climb, which is called
            tunnelling. See also:{' '}
            <Link href="/quantum-mechanics/tunnelling" className={LINK}>
              Tunnelling
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            Kinetic energy ½mv<sup>2</sup> and potential energy mgh trade places while their total stays constant, as
            long as friction is absent; with friction the missing energy has become heat.
          </li>
          <li>
            The speed after a drop Δh is √(2gΔh) whatever the mass or the path, and only differences in potential
            energy matter.
          </li>
          <li>
            Work is force times distance along the motion, the area under the force–distance graph, and the net work
            on a body equals the change in its kinetic energy; power is the rate of doing work.
          </li>
          <li>
            On a potential-energy curve the particle lives where E ≥ U, turns where E = U, feels a force equal to
            minus the slope, and rests stably in valleys and unstably on hilltops.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
