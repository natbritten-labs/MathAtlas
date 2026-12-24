import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HiddenSymmetries } from '@/components/Mechanics/Noether/HiddenSymmetries';
import { MoveTheWholeExperiment } from '@/components/Mechanics/Noether/MoveTheWholeExperiment';
import { TheNoetherMachine } from '@/components/Mechanics/Noether/TheNoetherMachine';

export const metadata: Metadata = {
  title: 'Symmetry and Conservation | Classical Mechanics | MathAtlas',
  description:
    'Momentum, angular momentum and energy are conserved because the laws do not care where you are, which way you face or what time it is. Shift, turn and delay an experiment, run Noether’s theorem as a machine, and find the hidden symmetry of the Kepler orbit.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function SymmetryAndConservationPage() {
  return (
    <MechanicsPageLayout slug="symmetry-and-conservation">
      <PageHeader title="Symmetry and Conservation" theme="orange">
        <p>
          Momentum, angular momentum and energy look like three separate discoveries. They are one. Each is conserved because the
          laws of physics do not care about something: where you are, which way you face, what time it is.
        </p>
        <p>
          In 1918 Emmy Noether proved that every such indifference comes with a conserved quantity, and gave the recipe for finding it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Move the Whole Experiment"
          theme="orange"
          description={
            <p>
              Add the tilt, the wall, the peg, the bowl or the pulse, one at a time, and see which charts stop being flat. For each,
              replay the experiment shifted, turned or delayed and check whether the green pucks keep to the dashed rings.
            </p>
          }
        />
        <MoveTheWholeExperiment />
        <DeepDive title="Three Indifferences, Three Laws" accentColor="orange">
          <p>
            Suppose the potential energy of a set of particles is unchanged when all of them are shifted together by a small distance
            ε along x. The change is ε times the sum of the slopes ∂U/∂x<sub>i</sub>, and each slope is minus the force on one
            particle, so the forces along x add up to zero. The total force is the rate of change of the total momentum, and
            P<sub>x</sub> is constant. For two particles this says that the force of the first on the second is equal and opposite to the
            force of the second on the first: for forces that come from a potential, Newton’s third law <em>is</em> the statement that space is the same everywhere.
          </p>
          <p>
            Turn every particle through a small angle ε about the origin instead. The change of U is now −ε times the total torque, so an
            energy that does not depend on direction means no net torque, and the angular momentum <em>L</em> is constant. And if U
            does not change with time while the particles stand still, then whatever the kinetic energy gains the potential energy loses, and
            E is constant. Physicists say that space is <em>homogeneous</em> (momentum) and <em>isotropic</em> (angular
            momentum) and that time is homogeneous (energy).
          </p>
          <p>
            A ball bouncing on the ground does not keep its momentum, but only because we left the Earth out of the system. Include it and the pair
            is as free to be shifted as any other, and the Earth recoils by just enough. The tilt, wall, peg and bowl of the demo are all
            like this: each is a piece of the world held fixed, and the missing momentum, angular momentum or energy has gone into whatever holds it. Friction
            is different. A steady drag looks the same everywhere and at all times, yet momentum and energy both drain away. The link between
            symmetry and conservation belongs to laws that come from an energy or a Lagrangian, and drag alone does not; include the molecules that carry off the heat and
            the laws return.
          </p>
          <p>
            One case needs care. On the tilted table the experiment shifted up the slope moves in exactly the same way, yet momentum up the
            slope is not conserved. The path did not notice the shift but the energy did. What survives is slightly different, P
            <sub>y</sub> + Mgt with g the pull down the slope, and the machine in the next demo finds it. See also:{' '}
            <Link href="/classical-mechanics/momentum-and-collisions" className={LINK}>
              Momentum and Collisions
            </Link>
            ,{' '}
            <Link href="/classical-mechanics/rotation" className={LINK}>
              Rotation and Angular Momentum
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Noether Machine"
          theme="orange"
          description={
            <p>
              Choose a system and a way of moving it, and read the three steps from left to right. Start with the corkscrew wire: try
              the shift along z, the turn and then the screw.
            </p>
          }
        />
        <TheNoetherMachine />
        <DeepDive title="Noether’s Theorem" accentColor="orange">
          <p>
            Describe a system by coordinates q<sub>i</sub> and a Lagrangian L, kinetic energy minus potential energy. Move the coordinates by
            q<sub>i</sub> → q<sub>i</sub> + ε δq<sub>i</sub>. If L does not change to first order in ε, then
          </p>
          <p className={FORMULA}>
            Q = Σ p<sub>i</sub> δq<sub>i</sub>, &nbsp;&nbsp; p<sub>i</sub> = ∂L/∂q̇<sub>i</sub>, &nbsp;&nbsp; is constant along every motion.
          </p>
          <p>
            The proof is one line. The change of L is Σ (∂L/∂q<sub>i</sub>) δq<sub>i</sub> + p<sub>i</sub> δq̇<sub>i</sub>, and the
            equations of motion say that ∂L/∂q<sub>i</sub> is dp<sub>i</sub>/dt, so the change is the rate of change of Σ p
            <sub>i</sub> δq<sub>i</sub>. If it is zero, Q does not change. If instead L changes by dK/dt for some function K of the coordinates and
            the time, the action changes only by a fixed amount at its two ends, the motions are the same, and Q = Σ p
            <sub>i</sub> δq<sub>i</sub> − K is constant. That is what happens for a boost, where K = Mx<sub>cm</sub>, and for lifting a ball in uniform gravity,
            where K = −mgt. A delay is the case δq = q̇ with K = L, and gives the energy Σ p<sub>i</sub>q̇<sub>i</sub> − L when L does not mention the time.
          </p>
          <p>
            Emmy Noether published the theorem in 1918 in “Invariante Variationsprobleme”, in Göttingen, where David Hilbert and Felix Klein had
            asked for help with the puzzle of energy conservation in Einstein’s general relativity. At first she could not hold a paid
            position there, because she was a woman. The paper has a second theorem, for symmetries that can be applied differently at every place and
            time, which is the one general relativity needs. The continuous symmetries of a system form a <em>Lie group</em>, and the theorem speaks of its
            infinitesimal elements. A mirror reflection cannot be done a little at a time, and in classical mechanics it gives no conserved quantity.
          </p>
          <p>
            The corkscrew shows why the theorem is more than bookkeeping: nobody would guess that L<sub>z</sub> + hp<sub>z</sub> is
            constant, but it can be read off the shape of the wire. See also:{' '}
            <Link href="/classical-mechanics/least-action" className={LINK}>
              Least Action
            </Link>
            ,{' '}
            <Link href="/lie-groups/symmetry-physics" className={LINK}>
              Lie Groups
            </Link>
            ,{' '}
            <Link href="/symmetry" className={LINK}>
              Symmetry
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Hidden Symmetries"
          theme="orange"
          description={
            <p>
              Watch the vector A stay still on a Kepler orbit, then change the law of force a little and watch it turn. In the last
              tab, find the speed at which the film of a large orbit matches that of a small one.
            </p>
          }
        />
        <HiddenSymmetries />
        <DeepDive title="Two Special Forces, and Similarity" accentColor="orange">
          <p>
            Rotations alone give a planet a constant angular momentum, and a central force that does not change with time gives it a
            constant energy. The inverse-square force has more:
          </p>
          <p className={FORMULA}>
            <strong>A</strong> = <strong>p</strong> × <strong>L</strong> − mk <strong>r̂</strong>, &nbsp;&nbsp; |<strong>A</strong>| = mke
          </p>
          <p>
            The vector points at the closest approach and its length is mk times the eccentricity e. It is named after Laplace, Runge and
            Lenz, though Hermann and Bernoulli had it before any of them; it has been found and found again. The symmetry behind it is not a
            movement of ordinary space. For bound orbits the angular momentum and <strong>A</strong> together behave as the rotations of a <em>four</em>-dimensional
            space. The spring force has its own enlarged symmetry, and its conserved quantities are the energies of the
            motions along each axis and the cross terms between them. Joseph Bertrand proved in 1873 that these are the only two
            central forces for which every bound orbit closes.
          </p>
          <p>
            The hidden symmetry outlived classical mechanics. The energy of an electron in hydrogen depends, to a good approximation, on
            only one quantum number, although nothing in the rotational symmetry requires it. In 1926 Wolfgang Pauli
            worked out those energies from the Runge–Lenz vector, with no wave equation at all. See also:{' '}
            <Link href="/quantum-mechanics/the-hydrogen-atom" className={LINK}>
              The Hydrogen Atom
            </Link>
            . The other way round, a small departure from the inverse square shows up as a turning ellipse: Mercury’s missing 43 seconds of arc per century. See
            also:{' '}
            <Link href="/relativity/geodesics" className={LINK}>
              Relativity
            </Link>
            ,{' '}
            <Link href="/classical-mechanics/gravity-and-orbits" className={LINK}>
              Gravity and Orbits
            </Link>
            .
          </p>
          <p>
            Scaling is a symmetry of another kind. If the potential energy is proportional to r<sup>n+1</sup>, so that the force goes as r
            <sup>n</sup>, then stretching lengths by λ and times by λ<sup>(1 − n)/2</sup> multiplies the kinetic and the potential energy by the
            same factor. The whole Lagrangian is multiplied by a constant, which changes no motion. L is not unchanged, so Noether’s
            theorem does not apply and nothing new is conserved; what comes out is a law relating one motion to another. Gravity, n = −2,
            gives T<sup>2</sup> ∝ a<sup>3</sup>. A spring, n = 1, gives a period that does not depend on the size of the swing. Constant
            forces, n = 0, give √length for pendulums swinging through equal angles and for falling bodies alike. Landau and Lifshitz call this <em>mechanical similarity</em>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            If the laws do not notice a shift, a turn or a delay, then momentum, angular momentum or energy is conserved; break the
            symmetry and that law fails, and only that one.
          </li>
          <li>
            Noether’s recipe: if moving the coordinates by δq leaves L unchanged, then Σ p δq is constant (less K, if L changes by dK/dt).
          </li>
          <li>
            The conserved quantity can be one nobody would guess, such as the mixture of L<sub>z</sub> and p<sub>z</sub> near a corkscrew.
          </li>
          <li>
            Some symmetries are hidden: the one behind the Runge–Lenz vector is why Kepler’s ellipses stay put, and scaling gives
            Kepler’s third law without solving anything.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
