import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheTopThatWillNotFall } from '@/components/Mechanics/RigidBodies/TheTopThatWillNotFall';
import { TheTumblingBook } from '@/components/Mechanics/RigidBodies/TheTumblingBook';
import { ThreeAxesOfABody } from '@/components/Mechanics/RigidBodies/ThreeAxesOfABody';

export const metadata: Metadata = {
  title: 'Spinning Bodies | Classical Mechanics | MathAtlas',
  description:
    'A thrown book will not spin steadily about its middle axis, and a tilted top refuses to fall. Simulate the tumbling of a rigid body and the slow circling of a gyroscope, and find the three axes every body has.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function SpinningBodiesPage() {
  return (
    <MechanicsPageLayout slug="spinning-bodies">
      <PageHeader title="Spinning Bodies" theme="orange">
        <p>
          Spin a book about its longest axis or its shortest and it turns steadily. Try the middle axis and it flips over,
          however carefully you throw it. A spinning top leans and, instead of falling, slowly circles.
        </p>
        <p>
          Rotation in three dimensions is where intuition stops working and the equations take over. Here they run in front of
          you, with angular velocity and angular momentum drawn on the body.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Tumbling Book"
          theme="orange"
          description={
            <p>
              Spin the book about each of its three axes in turn. Then make the middle-axis throw more and more accurate and see
              how little it helps.
            </p>
          }
        />
        <TheTumblingBook />
        <DeepDive title="Why the Middle Axis Is Unstable" accentColor="orange">
          <p>
            With no torque, <strong>L</strong> is fixed in space, but the body’s moments of inertia are fixed in the body, so it
            is simplest to write <strong>L</strong> along the body’s own axes, where it is (I<sub>1</sub>ω<sub>1</sub>, I
            <sub>2</sub>ω<sub>2</sub>, I<sub>3</sub>ω<sub>3</sub>). Seen from the turning body a fixed vector appears to turn the
            other way, d<strong>L</strong>/dt = <strong>L</strong> × <strong>ω</strong>, which spelled out is
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            I<sub>1</sub>ω̇<sub>1</sub> = (I<sub>2</sub> − I<sub>3</sub>)ω<sub>2</sub>ω<sub>3</sub>, &nbsp; I<sub>2</sub>ω̇
            <sub>2</sub> = (I<sub>3</sub> − I<sub>1</sub>)ω<sub>3</sub>ω<sub>1</sub>, &nbsp; I<sub>3</sub>ω̇<sub>3</sub> = (I
            <sub>1</sub> − I<sub>2</sub>)ω<sub>1</sub>ω<sub>2</sub>
          </p>
          <p>
            These are Euler’s equations, which Leonhard Euler worked out in the 1750s and set out in a book of 1765. They keep the
            kinetic energy ½(I<sub>1</sub>ω<sub>1</sub>
            <sup>2</sup> + I<sub>2</sub>ω<sub>2</sub>
            <sup>2</sup> + I<sub>3</sub>ω<sub>3</sub>
            <sup>2</sup>) and the size of <strong>L</strong> constant. Spin at ω about axis 2 with small ω<sub>1</sub> and ω
            <sub>3</sub>. To first order ω<sub>2</sub> = ω stays put, and differentiating the first equation and substituting the
            third gives
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ω̈<sub>1</sub> = λ<sup>2</sup>ω<sub>1</sub>, &nbsp;&nbsp; λ<sup>2</sup> = ω<sup>2</sup>(I<sub>3</sub> − I<sub>2</sub>
            )(I<sub>2</sub> − I<sub>1</sub>)/(I<sub>1</sub>I<sub>3</sub>)
          </p>
          <p>
            For the middle moment both brackets are positive, λ is real, and the small parts grow as e<sup>λt</sup>. For the
            largest or smallest moment the same calculation puts one bracket the other way round, λ<sup>2</sup> is negative, and
            the small parts merely oscillate. Exponential growth is why accuracy buys so little: a tilt ten times smaller takes
            only ln 10/λ longer to grow, and since each half-turn of the motion starts and ends at the smallest tilt, the time
            between flips grows by 2 ln 10/λ. Once the tilt is large the linear sum no longer holds and the full equations carry the
            body over and bring it back to a small tilt on the other side. The exact solution uses elliptic functions, and is
            the dashed curve in the demo.
          </p>
          <p>
            No real body is perfectly rigid. As it tumbles its parts flex, and flexing turns kinetic energy into heat without
            changing <strong>L</strong>. The least energy for a given <strong>L</strong> is L<sup>2</sup>/2I<sub>3</sub>, spinning
            about the axis of <em>greatest</em> moment, and so in the long run only that axis is safe. Explorer 1, the first
            American satellite, was launched in 1958 spinning about its long axis, the one of least moment. Its flexible
            antennas drained its energy and it was soon turning end over end.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Top That Will Not Fall"
          theme="orange"
          description={
            <p>
              Drop it with no spin, then with more and more, and compare the circling with the formula. Pause and press Step to
              watch the torque push the tip of L sideways.
            </p>
          }
        />
        <TheTopThatWillNotFall />
        <DeepDive title="Torque Turns Angular Momentum" accentColor="orange">
          <p>
            The law is <strong>τ</strong> = d<strong>L</strong>/dt, and it is a statement about vectors. A force along a velocity
            makes it longer; a force across a velocity turns it, and that is circular motion. In the same way a torque along{' '}
            <strong>L</strong> spins a body faster, and a torque across <strong>L</strong> turns it. The weight acts at distance l
            from the pivot, and its torque mgl sin θ is level, at right angles to the axle. If the spin is fast, nearly all of{' '}
            <strong>L</strong> lies along the axle with size Iω, and its level part, Iω sin θ, is swept round a circle at the rate
            Ω for which Ω · Iω sin θ = mgl sin θ:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            Ω = mgl/(Iω)
          </p>
          <p>
            The tilt cancels, and so does the mass. The formula leaves out the angular momentum of the circling itself, so it fails
            when the spin is slow. Steady circling at tilt θ in fact needs I<sub>1</sub>cos θ Ω<sup>2</sup> − IωΩ + mgl = 0, where I
            <sub>1</sub> is the moment about a line through the pivot across the axle. That has two roots, a slow one close to
            mgl/(Iω) and a fast one, and it has none at all if (Iω)<sup>2</sup> &lt; 4I<sub>1</sub>mgl cos θ. With θ = 0 this says
            how fast a top must spin to “sleep” upright: Iω ≥ 2√(I<sub>1</sub>mgl).
          </p>
          <p>
            A frictionless top keeps three things: its energy, the part of <strong>L</strong> along the vertical, and the part
            along the axle. The last two fix how fast it circles at each tilt, so the energy becomes ½I<sub>1</sub>θ̇
            <sup>2</sup> + V(θ) = constant, with the <em>effective potential</em>
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            V(θ) = (L<sub>z</sub> − L<sub>3</sub>cos θ)<sup>2</sup>/(2I<sub>1</sub>sin<sup>2</sup>θ) + mgl cos θ
          </p>
          <p>
            The tilt swings to and fro in the valley of V like a ball in a bowl: that is nutation. Let go from rest and the axle
            must drop a little to pick up the sideways speed it needs, so the trace has cusps; push it forward and they smooth
            into waves; push it backward and they become loops. See also:{' '}
            <Link href="/classical-mechanics/least-action" className={LINK}>
              The Principle of Least Action
            </Link>
            , where equations of this kind come out of one function.
          </p>
          <p>
            It is tempting to explain everything that rolls this way. A rolling coin that leans is indeed turned into its lean
            partly by gyroscopic torque. But a bicycle’s wheels carry little angular momentum compared with what it would take to
            hold up a rider, and what keeps it up is mostly that its steering turns it into a fall, bringing the wheels back
            underneath. Gyroscopic effects help the steering turn; they do not hold the bicycle up by themselves.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three Axes of a Body"
          theme="orange"
          description={
            <p>
              Drag the balls to build a body and drag ω on the globe until L lines up with it. Then open the second tab and slide
              the energy to see where the tumbling of the book comes from.
            </p>
          }
        />
        <ThreeAxesOfABody />
        <DeepDive title="The Inertia Tensor, Its Axes and the Rolling Ellipsoid" accentColor="orange">
          <p>
            A piece of mass m at <strong>r</strong> in a turning body moves at <strong>ω</strong> × <strong>r</strong>, and adds
            m<strong>r</strong> × (<strong>ω</strong> × <strong>r</strong>) to the angular momentum. Expanding and adding up the
            pieces gives <strong>L</strong> = I<strong>ω</strong>, where I is now a 3 × 3 matrix, the <em>inertia tensor</em>,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            I<sub>ij</sub> = Σ m(r<sup>2</sup>δ<sub>ij</sub> − x<sub>i</sub>x<sub>j</sub>)
          </p>
          <p>
            in which δ<sub>ij</sub> is 1 when i = j and 0 otherwise. The diagonal entries are the ordinary moments about the x, y
            and z axes; the others measure how lopsided the body is about them. The moment about a unit direction{' '}
            <strong>n</strong> is <strong>n</strong> · I<strong>n</strong>. A matrix usually changes the direction of the vector it
            acts on, and that is the whole reason <strong>L</strong> and <strong>ω</strong> need not be parallel. The directions it
            leaves alone are its eigenvectors. A real symmetric matrix always has three of them at right angles, however strange the
            body, and those are the principal axes. See also:{' '}
            <Link href="/linear-algebra/eigenvectors" className={LINK}>
              Eigenvectors
            </Link>
            .
          </p>
          <p>
            In 1834 Louis Poinsot turned torque-free motion into a picture. The surface <strong>ω</strong> · I<strong>ω</strong> =
            2T, where T is the kinetic energy, is an ellipsoid fixed in the body, with <strong>ω</strong> on it. Its
            outward normal there is along I<strong>ω</strong> = <strong>L</strong>, which is fixed in space, and{' '}
            <strong>ω</strong> · <strong>L</strong> = 2T is constant as well. So the ellipsoid always touches one fixed plane, at
            the tip of <strong>ω</strong>, and since the points on the axis of rotation are momentarily at rest it rolls on the
            plane without slipping. The curve of contact on the ellipsoid is the polhode. In the first demo the faint grid is that
            plane. The second tab here draws the same curves on the sphere of constant |<strong>L</strong>| instead: near the least
            and greatest axes the energy has a maximum or minimum on the sphere, with closed loops round it, and at the middle axis
            it has a saddle, whose level curve is a cross.
          </p>
          <p>
            If two moments are equal the curves are plain circles, and the body wobbles steadily: its symmetry axis goes round{' '}
            <strong>L</strong> at the rate L/I<sub>1</sub>. For a thin plate the moment about its axis is twice the moment about a
            diameter, so when the tilt is small the wobble is twice as fast as the spin. Richard Feynman saw a plate do this when
            someone threw one in the Cornell cafeteria, worked out the ratio for fun, and later wrote that puzzling over it led
            him back to physics. See also:{' '}
            <Link href="/lie-groups/so3-rotations" className={LINK}>
              rotations in three dimensions
            </Link>{' '}
            and{' '}
            <Link href="/lie-groups/su2-quaternions" className={LINK}>
              quaternions
            </Link>
            , which these simulations use to keep track of which way the body is facing.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            A free body spins stably about its axes of greatest and least moment and flips over, again and again, about the middle
            one; a more careful throw only delays it.
          </li>
          <li>
            With no torque the angular momentum <strong>L</strong> stays fixed in space while the angular velocity{' '}
            <strong>ω</strong> wanders round it.
          </li>
          <li>
            A torque across <strong>L</strong> turns it instead of lengthening it, so a fast top circles at about mgl/(Iω) rather than
            falling.
          </li>
          <li>
            Every body has three perpendicular principal axes along which <strong>L</strong> and <strong>ω</strong> line up; about
            any other axle its bearings are shaken.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
