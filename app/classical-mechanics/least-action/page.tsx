import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AnyCoordinatesYouLike } from '@/components/Mechanics/Action/AnyCoordinatesYouLike';
import { BendThePath } from '@/components/Mechanics/Action/BendThePath';
import { TheFastestSlide } from '@/components/Mechanics/Action/TheFastestSlide';

export const metadata: Metadata = {
  title: 'The Principle of Least Action | Classical Mechanics | MathAtlas',
  description:
    'Of all the ways to get from here to there, the one that happens makes the action stationary. Bend a path by hand until it obeys Newton, let T − V produce equations of motion in any coordinates, and race beads down wires to find the cycloid.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function LeastActionPage() {
  return (
    <MechanicsPageLayout slug="least-action">
      <PageHeader title="The Principle of Least Action" theme="orange">
        <p>
          Newton’s laws say what happens next, moment by moment. The same physics can be stated by looking at the whole
          journey at once: of all the conceivable ways of getting from here to there in a given time, the one that
          actually happens makes a certain total, the action, stationary.
        </p>
        <p>It sounds like magic, and it is equivalent to F = ma.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Bend the Path"
          theme="orange"
          description={
            <p>
              Drag the handles to make the action as small as you can, then show Newton’s path and see how close you came.
              Try the other forces, and give the spring a long time to find a path that is stationary but not the least.
            </p>
          }
        />
        <BendThePath />
        <DeepDive title="The Action, and Why It Gives F = ma" accentColor="orange">
          <p>
            Write T for the kinetic energy and V for the potential energy. The difference L = T − V is called the{' '}
            <em>Lagrangian</em>, and the action of a path q(t) from time 0 to time t<sub>1</sub> is its total:
          </p>
          <p className={FORMULA}>
            S = ∫ L dt = ∫ (½ m q̇<sup>2</sup> − V(q)) dt
          </p>
          <p>
            Now change the path slightly, to q + εη, where η is zero at both ends. To first order in ε the action changes
            by ε ∫ (∂L/∂q · η + ∂L/∂q̇ · η̇) dt, and integrating the second term by parts turns this into ε ∫ (∂L/∂q −
            d/dt ∂L/∂q̇) η dt. If that is to vanish for <em>every</em> wiggle η, the bracket must be zero at every
            instant. That is the Euler–Lagrange equation:
          </p>
          <p className={FORMULA}>d/dt (∂L/∂q̇) = ∂L/∂q</p>
          <p>
            For L = ½mq̇<sup>2</sup> − V the left side is d/dt(mq̇) = ma, and the right side is −dV/dq, which is the
            force. So the stationary path is exactly the one with F = ma, and a path that breaks F = ma anywhere can be
            improved there. In the demo, the violet and rose arrows differ precisely where a wiggle would change the action
            to first order.
          </p>
          <p>
            Stationary does not mean least. The second-order change decides, and for a spring of angular frequency ω it is
            positive for every wiggle only while the time allowed is less than half a period, π/ω. After that, a one-hump
            wiggle gains more from the potential energy than it costs in kinetic energy, and the true path is a saddle.
            Over a short enough time the true path is always a minimum. The old name survives from Pierre Louis Maupertuis,
            who announced a principle of least action in 1744 and saw in it the economy of nature. Leonhard Euler gave the
            mathematics of it the same year, Joseph-Louis Lagrange made it the engine of his <em>Mécanique analytique</em>{' '}
            (1788), and William Rowan Hamilton put it in the form used here in 1834.
          </p>
          <p>
            How does the ball know where it is going to land, so as to choose the best path? It does not. The principle is
            a restatement of a law that acts locally, moment by moment; the pinned endpoint is part of the question we ask,
            not something the ball consults. The deeper reason it works comes from quantum mechanics, where every path
            contributes a small rotating arrow with angle S/ħ. Near a stationary path the arrows line up and add; elsewhere
            they point every way and cancel. See also:{' '}
            <Link href="/quantum-field-theory/the-path-integral" className={LINK}>
              The Path Integral
            </Link>{' '}
            in Quantum Field Theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Any Coordinates You Like"
          theme="orange"
          description={
            <p>
              Pick a system, drag it, and let go: the orange body follows from T − V alone, and the lime ring is the same
              thing done by Newton’s laws. On the spinning hoop, sweep the spin rate slowly up through the critical value.
            </p>
          }
        />
        <AnyCoordinatesYouLike />
        <DeepDive title="Generalised Coordinates" accentColor="orange">
          <p>
            The smallest number of quantities that fix a system’s position is its number of <em>degrees of freedom</em>:
            one for a pendulum, two for a pendulum on a cart. Any set of that many quantities will do as coordinates,
            whether lengths, angles or something stranger, because the action is a number belonging to the path, and a
            stationary path is stationary however it is described. Each coordinate q<sub>i</sub> gets its own equation,
          </p>
          <p className={FORMULA}>
            d/dt (∂L/∂q̇<sub>i</sub>) = ∂L/∂q<sub>i</sub>
          </p>
          <p>
            and all of them have the same form. The quantity p<sub>i</sub> = ∂L/∂q̇<sub>i</sub> is the momentum belonging to
            that coordinate. For a distance it is ordinary momentum, and for an angle it is angular momentum.
          </p>
          <p>
            Why do the tension in the rod and the push of the hoop never appear? Because the coordinates can only describe
            motions that respect the constraint, and in any such displacement, at a fixed moment, an ideal constraint force
            does no work: a rod pulls at right angles to the arc. Dropping forces that do no work in the allowed
            displacements is the idea behind d’Alembert’s principle (1743). The constraint can even move. The hoop is
            turned by a motor, its push does work on the bead, and T + V is not conserved; but L does not mention the time,
            and so q̇ ∂L/∂q̇ − L is. For the hoop that is ½mR<sup>2</sup>θ̇<sup>2</sup> plus the effective potential drawn
            in the demo.
          </p>
          <p>
            If a coordinate does not appear in L, though its rate of change may, the right side of its equation is zero and
            its momentum is constant. Such a coordinate is called <em>cyclic</em>. The cart’s position is cyclic, so horizontal momentum is
            conserved; the planet’s angle is cyclic, so angular momentum is. See also:{' '}
            <Link href="/classical-mechanics/symmetry-and-conservation" className={LINK}>
              Symmetry and Conservation
            </Link>
            .
          </p>
          <p>
            Nothing in the method asks whether the coordinates are attached to something that turns. Write T in rotating
            coordinates and the centrifugal and Coriolis terms arrive by themselves, with the right signs. See also:{' '}
            <Link href="/classical-mechanics/moving-frames" className={LINK}>
              Moving and Spinning Frames
            </Link>
            . Lagrange was proud that all of this was algebra: the preface to his book announces that no diagrams will be
            found in it. Friction is the main thing left out, because it is not the slope of a potential energy; it has to
            be added to the equations by hand, as the hoop’s friction switch does.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Fastest Slide"
          theme="orange"
          description={
            <p>
              Shape a wire from A to B, race a bead down it against the others, then reveal the fastest. The other tabs time
              beads from different heights in a bowl, send a lifeguard to a swimmer, and show how light solves the puzzle.
            </p>
          }
        />
        <TheFastestSlide />
        <DeepDive title="The Brachistochrone, and Other Things That Are Least" accentColor="orange">
          <p>
            In June 1696 Johann Bernoulli challenged the mathematicians of Europe to find the curve of quickest descent,
            the <em>brachistochrone</em>. Galileo had shown in 1638 that a bead on a circular arc beats one on the
            straight chord, and seems to have believed the arc to be the best. Solutions came from Leibniz, from Johann’s brother Jakob
            Bernoulli, from l’Hôpital, and from an anonymous author in England: Newton, who by his niece’s account came
            home tired from the Mint, and had solved it before he slept. Bernoulli is said to have recognised the author
            at once, “as the lion is known by his claw”.
          </p>
          <p>
            With y measured downward from the start, energy conservation gives the speed √(2gy), so the time is
          </p>
          <p className={FORMULA}>
            time = ∫ √((1 + y′<sup>2</sup>) / (2gy)) dx
          </p>
          <p>
            This is an action with x playing the part of time. The integrand does not mention x, so y′ ∂F/∂y′ − F is
            constant along the best curve, exactly as energy is constant in mechanics, and that simplifies to y(1 + y′
            <sup>2</sup>) = 2r. Its solution is the cycloid x = r(θ − sin θ), y = r(1 − cos θ), along which the bead takes
            a time θ√(r/g). The curve starts vertically, and it goes below B whenever B is more than π/2 times as far
            across as down. Johann Bernoulli’s own route was through light: sin θ/v constant in a medium where v = √(2gy)
            is the same equation. See also:{' '}
            <Link href="/integral-calculus/applications-of-integration" className={LINK}>
              Applications of Integration
            </Link>
            .
          </p>
          <p>
            Turned upside down, the cycloid has a second property, found by Huygens in 1659: a bead released at rest
            anywhere on it reaches the bottom in the same time, π√(r/g). Measured along the curve from the bottom, the height is s
            <sup>2</sup>/8r, so the energy is that of a spring and the swing is exactly regular. A pendulum whose string
            wraps against cycloidal cheeks moves on such a curve, and so keeps time whatever its amplitude. See also:{' '}
            <Link href="/classical-mechanics/oscillations" className={LINK}>
              Oscillations and Resonance
            </Link>
            .
          </p>
          <p>
            Once looked for, stationary principles are everywhere: soap films settle into surfaces of least area (see also:{' '}
            <Link href="/minimal-surfaces/variational-calculus" className={LINK}>
              Minimal Surfaces
            </Link>
            ) and geodesics are paths of stationary length on a curved surface (see also:{' '}
            <Link href="/differential-geometry/geodesics" className={LINK}>
              Differential Geometry
            </Link>
            ). A caution: that nature “economises” is a way of writing laws, not a purpose behind them. Any law whose forces
            come from a potential can be written so, and the quantity is often not least but only stationary.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>The action of a path is the total, over time, of kinetic minus potential energy.</li>
          <li>
            The path that obeys F = ma is the one whose action is stationary: a minimum over short times, sometimes a saddle
            over long ones.
          </li>
          <li>
            Write T − V in any coordinates and the equations of motion follow, with no constraint forces to find and a
            conserved momentum for every coordinate that does not appear.
          </li>
          <li>
            The quickest wire is a cycloid and the quickest crossing obeys Snell’s law: asking what is stationary works well
            beyond mechanics.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
