import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HonestSimulations } from '@/components/Mechanics/PhaseSpace/HonestSimulations';
import { OnePointIsTheWholeState } from '@/components/Mechanics/PhaseSpace/OnePointIsTheWholeState';
import { TheBlobKeepsItsArea } from '@/components/Mechanics/PhaseSpace/TheBlobKeepsItsArea';

export const metadata: Metadata = {
  title: 'Phase Space and Hamilton’s Equations | Classical Mechanics | MathAtlas',
  description:
    'Plot position against momentum and a whole motion becomes one curve. Drag a pendulum and its phase point together, follow a blob of possible states that stretches without changing area, and race four integrators to see why some simulations stay honest for ever.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function PhaseSpacePage() {
  return (
    <MechanicsPageLayout slug="phase-space">
      <PageHeader title="Phase Space and Hamilton’s Equations" theme="orange">
        <p>
          To know everything a pendulum will ever do you need two numbers: where it is, and how fast it is going. Plot
          those two numbers as one point, and the pendulum’s whole future is a curve through that point.
        </p>
        <p>
          The space of all such points is called phase space. Motion in it obeys a rule that position alone never
          reveals: it flows like an incompressible fluid.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="One Point Is the Whole State"
          theme="orange"
          description={
            <p>
              Drag and flick the pendulum, or drag the point in the plane beside it. Look for the dashed curve that
              divides swinging from going over the top, then try to make two curves cross.
            </p>
          }
        />
        <OnePointIsTheWholeState />
        <DeepDive title="The Hamiltonian, and Why Curves Never Cross" accentColor="orange">
          <p>
            Newton’s law is about acceleration, so a position alone does not settle what happens next; the velocity is
            needed too. In place of velocity, phase space uses momentum. For any coordinate q, whether a distance or an
            angle, the momentum that goes with it is p = ∂L/∂q̇, where L is the Lagrangian, kinetic minus potential
            energy. For a mass on a spring that is mv; for a pendulum’s angle it is ml<sup>2</sup> times the angular
            velocity, the angular momentum. See also:{' '}
            <Link href="/classical-mechanics/least-action" className={LINK}>
              The Principle of Least Action
            </Link>
            .
          </p>
          <p>
            The <em>Hamiltonian</em> is H = pq̇ − L, written in terms of q and p. For every system in this demo it is
            simply the total energy, p<sup>2</sup>/2M + V(q), where M is the mass or, for an angle, the moment of
            inertia. Between 1834 and 1835 William Rowan Hamilton showed that the motion is then given by a pair of
            equations:
          </p>
          <p className={FORMULA}>q̇ = ∂H/∂p, &nbsp;&nbsp; ṗ = −∂H/∂q</p>
          <p>
            Both are first order: they say where the point (q, p) goes next and ask nothing about where it has been.
            One point determines the whole curve, forwards and backwards. Two different curves therefore cannot cross,
            because a state at the crossing would have two futures. (The figure of eight at an unstable point is not an
            exception. The balance point is a curve by itself, and the curves that lead to it and from it take for ever
            to arrive and to leave.) See also:{' '}
            <Link href="/diff-equations/phase-portraits" className={LINK}>
              Phase Portraits
            </Link>{' '}
            in Differential Equations.
          </p>
          <p>
            The velocity of the phase point, (∂H/∂p, −∂H/∂q), is the gradient of H turned through a right angle. So the
            point always moves along a level curve of H, never across one, and that is the conservation of energy. Its
            speed is the length of the gradient, which is large where the level curves crowd together. At a minimum of
            V the curves close into ovals round a <em>centre</em>. At a maximum they form a <em>saddle</em>, where a tiny
            offset grows as e<sup>ωt</sup>; for a pendulum ω = √(g/l), the same number that sets the rhythm of its
            small swings.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Blob Keeps Its Area"
          theme="orange"
          description={
            <p>
              Place or draw a blob of possible states, press Play, and watch the area readout while the blob is stretched
              and wound up. Then press Reverse time, switch on friction, and open the second panel to see a scrambled
              picture come back.
            </p>
          }
        />
        <TheBlobKeepsItsArea />
        <DeepDive title="Liouville’s Theorem" accentColor="orange">
          <p>
            Treat the motion of all phase points together as the flow of a fluid with velocity (q̇, ṗ). Whether a fluid
            is being compressed is measured by the divergence of its velocity, and Hamilton’s equations make that zero:
          </p>
          <p className={FORMULA}>
            ∂q̇/∂q + ∂ṗ/∂p = ∂<sup>2</sup>H/∂q∂p − ∂<sup>2</sup>H/∂p∂q = 0
          </p>
          <p>
            So area in the phase plane is conserved, and with more coordinates the volume of phase space is. The
            calculation goes back to Joseph Liouville in 1838, and the result is Liouville’s theorem. It holds for any
            H, even one that changes with time. With friction −γp the divergence is −γ instead, and every area shrinks
            as e<sup>−γt</sup>. Maps of phase space that preserve this structure are called <em>canonical</em> or{' '}
            <em>symplectic</em> transformations, and following the motion for any length of time is one of them.
          </p>
          <p>
            One consequence is that a system without friction has no attractors: a blob cannot drain into a point or a
            closed loop, because it would have to lose area on the way. Another is the foundation of statistical
            mechanics. A cloud of states that begins evenly spread over an energy shell remains so, which is why
            physicists can take all the states of an isolated gas at one energy to be equally likely.
          </p>
          <p>
            The winding-up in the demo is called <em>phase mixing</em>. Nothing is lost, and reversing time undoes it.
            But anyone who can see only the coarse cells will find the blob spread over more and more of them, and would
            need impossibly precise knowledge to run it back. That is a hint of how irreversible behaviour, and the
            growth of entropy, can come out of reversible laws. It is only a hint: why the world began in such a small
            cell is a separate question. See also:{' '}
            <Link href="/information-theory/shannon-entropy" className={LINK}>
              Shannon Entropy
            </Link>
            .
          </p>
          <p>
            In 1890 Henri Poincaré proved that an area-preserving flow in a bounded region must bring almost every state
            back arbitrarily close to where it started, infinitely often. The second panel is the simplest case: a
            finite number of cells can only be rearranged in finitely many ways, so a rule that never merges two of them
            must eventually repeat. Quantum mechanics adds a last twist. Phase space is not infinitely divisible: the
            smallest meaningful cell for one coordinate has an area of about Planck’s constant, 6.6 × 10<sup>−34</sup>{' '}
            J·s, and the uncertainty principle says that no state can be squeezed into much less. See also:{' '}
            <Link href="/quantum-mechanics/position-and-momentum" className={LINK}>
              Position and Momentum
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Honest Simulations"
          theme="orange"
          description={
            <p>
              Every animation in this module is a computer taking small steps. Run four ways of stepping side by side,
              make the step coarser, then fill the table to a million periods and see which of them can be trusted.
            </p>
          }
        />
        <HonestSimulations />
        <DeepDive title="Accuracy Against Structure" accentColor="orange">
          <p>
            The obvious way to step forward is Euler’s: work out q̇ and ṗ now, and move along them for a time h. On a
            spring of unit mass and stiffness that multiplies the energy by exactly 1 + h<sup>2</sup>, every step. The
            classical Runge–Kutta method looks ahead four times, and its error after a fixed time falls as h
            <sup>4</sup>. It still multiplies the spring’s energy by 1 − h<sup>6</sup>/72 + h<sup>8</sup>/576 each step.
            That is as good as 1 for a short run, but over a long one the small factors multiply up, always in the same
            direction. See also:{' '}
            <Link href="/diff-equations/numerical" className={LINK}>
              Numerical Methods
            </Link>
            .
          </p>
          <p>
            <em>Symplectic Euler</em> changes one thing: it updates p first and then uses the new p to update q. Each
            half is a shear, and a shear preserves area exactly, so the whole step does too. <em>Leapfrog</em> is half
            a push, a full drift, and half a push: three shears, and symmetric in time, which makes it second-order
            accurate. Methods that preserve area in this sense are called symplectic. They copy the geometry of
            Hamilton’s equations, even where they miss the numbers.
          </p>
          <p>
            Why does that keep the energy in bounds? The step of a symplectic method is, to extraordinary accuracy, the
            <em> exact</em> motion of a slightly different system, with a <em>shadow Hamiltonian</em> close to the true
            one. So the method conserves the shadow energy, and the true energy can only wobble about it. For the unit
            spring the conserved quantities can be written down:
          </p>
          <p className={FORMULA}>
            ½(p<sup>2</sup> + q<sup>2</sup>) − ½hpq, &nbsp;&nbsp; ½(p<sup>2</sup> + (1 − h<sup>2</sup>/4) q<sup>2</sup>)
          </p>
          <p>
            for symplectic Euler and for leapfrog, each exact to the last digit. Reading a numerical method as the exact
            solution of a nearby problem is called backward error analysis. It says nothing about timing: a leapfrog
            planet keeps its size and shape, but its period is slightly wrong and its ellipse slowly turns.
          </p>
          <p>
            The leapfrog has been found many times over. It is the construction of straight runs and sudden kicks in
            Newton’s geometric proof of the equal-areas law in the <em>Principia</em> (see also:{' '}
            <Link href="/classical-mechanics/gravity-and-orbits" className={LINK}>
              Gravity and Orbits
            </Link>
            ). It carries the name of Carl Størmer, who used it in 1907, and of Loup Verlet, who used it in 1967 to
            simulate the atoms of a liquid. In 1991 Jack Wisdom and Matthew Holman devised a symplectic map for the
            Solar System that steps along exact ellipses between the kicks. Long integrations, with maps like theirs and
            by other methods, have found that the planets’ orbits are themselves chaotic, over times of millions of
            years. See also:{' '}
            <Link href="/classical-mechanics/chaos" className={LINK}>
              Chaos
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            Position and momentum together make one point in phase space, and that point determines the whole motion,
            past and future.
          </li>
          <li>
            Hamilton’s equations q̇ = ∂H/∂p and ṗ = −∂H/∂q carry the point along a level curve of the energy, and two
            different curves never cross.
          </li>
          <li>
            Any blob of states keeps its area exactly, however it is stretched and wound up; only friction can shrink
            it.
          </li>
          <li>
            A simulation whose every step preserves area keeps its energy error bounded; one that does not drifts in the
            end, however accurate each step.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
