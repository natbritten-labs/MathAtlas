import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DrawAJourney } from '@/components/Mechanics/Motion/DrawAJourney';
import { ConstantAcceleration } from '@/components/Mechanics/Motion/ConstantAcceleration';
import { TwoDirectionsAtOnce } from '@/components/Mechanics/Motion/TwoDirectionsAtOnce';

export const metadata: Metadata = {
  title: 'Describing Motion | Classical Mechanics | MathAtlas',
  description:
    'Position, velocity and acceleration as three graphs of one journey. Draw a walk and watch its slopes, drop a ball under a strobe light, check that heavy and light fall together, and launch a projectile whose two directions never affect each other.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function DescribingMotionPage() {
  return (
    <MechanicsPageLayout slug="describing-motion">
      <PageHeader title="Describing Motion" theme="orange">
        <p>
          Before asking why things move, we need a language for how they move. Three quantities do the whole job:
          where a thing is, how fast that is changing, and how fast <em>that</em> is changing. They are called
          position, velocity and acceleration, and each is the slope of the graph of the one before.
        </p>
        <p>
          This lesson only describes. Nothing here says what causes a motion; that is the business of forces. See
          also:{' '}
          <Link href="/classical-mechanics/force-and-newtons-laws" className={LINK}>
            Force and Newton’s Laws
          </Link>
          .
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Draw a Journey"
          theme="orange"
          description={
            <p>
              Press Play and watch the walker act out the top graph. Then draw your own journey across it with a
              finger or the mouse: steep means fast, flat means stopped, downhill means walking back.
            </p>
          }
        />
        <DrawAJourney />
        <DeepDive title="Slopes One Way, Areas the Other" accentColor="orange">
          <p>
            Velocity is how much the position changes per second. Over a stretch of time it is Δx/Δt, the slope of the
            straight line joining two points of the position graph: the <em>average</em> velocity. Shrink the stretch
            towards a single instant and the line becomes the tangent, and its slope the <em>instantaneous</em>{' '}
            velocity, the thing a speedometer shows. In the language of calculus, velocity is the derivative of
            position, v = dx/dt, and acceleration is the derivative of velocity, a = dv/dt. Read the other way,
            position is the integral of velocity: in a short time Δt the walker moves v Δt, a thin strip under the
            velocity graph, and the strips add up to the change in position. Strips below the axis count as negative.
            See also:{' '}
            <Link href="/differential-calculus" className={LINK}>
              Differential Calculus
            </Link>{' '}
            and{' '}
            <Link href="/integral-calculus" className={LINK}>
              Integral Calculus
            </Link>
            .
          </p>
          <p>
            Two pairs of words are easy to mix up. <em>Displacement</em> is where you ended minus where you began, and
            it has a sign; <em>distance</em> is the ground covered, and it never does. Walk 8 m out and 8 m back: the
            distance is 16 m, the displacement zero. In the same way <em>velocity</em> has a direction and{' '}
            <em>speed</em> is its size. Acceleration is the rate of change of velocity, not of speed, which is why a
            negative acceleration can mean speeding up: a walker going backwards faster and faster has a velocity
            that is becoming more negative. Something speeds up when its velocity and acceleration have the same sign
            and slows down when they have opposite signs.
          </p>
          <p>
            Velocity is measured in metres per second. Acceleration is the change in that per second, so metres per
            second, per second, written m/s². An acceleration of 2 m/s² means that each second the velocity is 2 m/s
            more than it was the second before.
          </p>
          <p>
            The idea of plotting a changing quantity against time is medieval. In the 1330s a group of scholars at
            Merton College, Oxford, worked out what is now called the Merton rule: a body whose speed grows steadily
            covers the same distance as one moving the whole time at the average of the first and last speeds. On a
            velocity graph that says a trapezium has the same area as a rectangle of its mean height. Three centuries
            later Galileo made such reasoning the foundation of a science of motion in <em>Two New Sciences</em>{' '}
            (1638), and applied it to things that fall.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Constant Acceleration"
          theme="orange"
          description={
            <p>
              Release the ball and read the gaps between flashes; then throw it upwards and look at the top of its
              flight. In “Heavy and light”, drop two different balls with no air, then switch the air on.
            </p>
          }
        />
        <ConstantAcceleration />
        <DeepDive title="Three Formulas from One Straight Line" accentColor="orange">
          <p>
            When the acceleration a is constant, the velocity graph is a straight line of slope a starting at v
            <sub>0</sub>:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            v = v<sub>0</sub> + at
          </p>
          <p>
            The change in position is the area under that line, a trapezium with parallel sides v<sub>0</sub> and v
            and width t. Its area is the mean of the two sides times the width, ½(v<sub>0</sub> + v)t, which is the
            Merton rule. Putting in v = v<sub>0</sub> + at gives the second formula, and eliminating t between the two
            gives the third:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            x = x<sub>0</sub> + v<sub>0</sub>t + ½at<sup>2</sup> &nbsp;&nbsp;&nbsp;&nbsp; v<sup>2</sup> = v<sub>0</sub>
            <sup>2</sup> + 2a(x − x<sub>0</sub>)
          </p>
          <p>
            From rest the distance grows as t<sup>2</sup>: 1, 4, 9, 16 units after 1, 2, 3, 4 equal intervals, so the
            distances covered <em>within</em> successive intervals are 1, 3, 5, 7. This odd-number rule is how Galileo
            recognised constant acceleration. Free fall was too quick to time with the clocks he had, so he slowed it
            down, rolling balls along a gently sloping groove and timing them over measured distances. A ramp dilutes
            gravity without changing the character of the motion. (A rolling ball also spins, which slows it further;
            see also:{' '}
            <Link href="/classical-mechanics/rotation" className={LINK}>
              Rotation and Angular Momentum
            </Link>
            .)
          </p>
          <p>
            Why do all bodies fall alike when there is no air? The pull of gravity on a body is proportional to its
            mass, and so is its reluctance to be accelerated, its inertia. The two cancel: twice the mass means twice
            the pull on twice as much to move. See also:{' '}
            <Link href="/classical-mechanics/force-and-newtons-laws" className={LINK}>
              Force and Newton’s Laws
            </Link>
            . Air spoils the cancellation because drag depends on size, shape and speed but not on mass. The story
            that Galileo proved the point by dropping balls from the Leaning Tower of Pisa is probably a legend: it
            comes from a biography written by his pupil Vincenzo Viviani long afterwards, and nothing Galileo
            published describes it. What he did publish, in <em>Two New Sciences</em>, is an argument: tie a heavy
            stone to a light one. If heavy things fell faster, the light one should hold the heavy one back, yet the
            pair together is heavier than either and should fall faster still. The assumption contradicts itself.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two Directions at Once"
          theme="orange"
          description={
            <p>
              Drag the blue arrow to set the launch velocity and let go to fire. Watch the two thin arrows on the ball:
              the sideways one never changes. Then try “Drop a second ball” and “A target that drops”.
            </p>
          }
        />
        <TwoDirectionsAtOnce />
        <DeepDive title="Why the Two Directions Do Not Mix" accentColor="orange">
          <p>
            In two dimensions position, velocity and acceleration become <em>vectors</em>: arrows with a size and a
            direction. Any such arrow can be split into a horizontal and a vertical component, and a launch at speed v
            <sub>0</sub> and angle θ has components v<sub>0</sub> cos θ across and v<sub>0</sub> sin θ up. With no
            air, the acceleration is <strong>a</strong> = (0, −g): nothing at all sideways. So the horizontal motion
            is a steady walk, x = v<sub>0</sub> cos θ · t, and the vertical motion is the falling ball of the
            previous demo, y = h + v<sub>0</sub> sin θ · t − ½gt<sup>2</sup>. Neither equation contains the other’s
            variable. That the sideways velocity persists with nothing pushing it is a first meeting with Newton’s
            first law. See also:{' '}
            <Link href="/vector-calculus" className={LINK}>
              Vector Calculus
            </Link>
            .
          </p>
          <p>
            Eliminate t and the path is a parabola, as Galileo showed in <em>Two New Sciences</em> (1638). On level
            ground the ball is in the air for 2v<sub>0</sub> sin θ / g, rises (v<sub>0</sub> sin θ)<sup>2</sup> / 2g
            and travels
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            R = v<sub>0</sub>
            <sup>2</sup> sin 2θ / g
          </p>
          <p>
            Since sin 2θ is largest at θ = 45° and takes the same value at θ and 90° − θ, a 45° launch goes furthest
            and complementary angles land together. From a height h above the landing ground the best angle falls to
            arctan(v<sub>0</sub> / √(v<sub>0</sub>
            <sup>2</sup> + 2gh)). All the paths with one launch speed lie under a single curve, itself a parabola,
            y = h + v<sub>0</sub>
            <sup>2</sup>/2g − gx<sup>2</sup>/2v<sub>0</sub>
            <sup>2</sup>: the “parabola of safety”, drawn dotted in the demo. Anything outside it cannot be reached at
            that speed.
          </p>
          <p>
            Air resistance breaks the independence. Drag on a ball grows roughly as the square of its speed and points
            against the velocity, so its vertical part depends on how fast the ball is moving sideways. The equations
            can no longer be solved with a formula and the demo steps them numerically. The path is lopsided, steeper
            coming down than going up, and the best angle is below 45°.
          </p>
          <p>
            One more way to see the independence: watch from a cart rolling along under the ball at the ball’s
            horizontal speed. From the cart the ball simply goes straight up and comes straight down. The parabola is
            that up-and-down motion seen by someone the cart is moving past. See also:{' '}
            <Link href="/classical-mechanics/moving-frames" className={LINK}>
              Moving and Spinning Frames
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            Velocity is the slope of the position–time graph and acceleration is the slope of the velocity–time graph;
            the area under the velocity graph is the displacement.
          </li>
          <li>
            Acceleration says how the velocity is changing, not which way the thing is moving: at the top of a throw
            the velocity is zero and the acceleration is still −g.
          </li>
          <li>
            With constant acceleration, v = v<sub>0</sub> + at, x = x<sub>0</sub> + v<sub>0</sub>t + ½at<sup>2</sup>{' '}
            and v<sup>2</sup> = v<sub>0</sub>
            <sup>2</sup> + 2aΔx; without air every body falls this way, whatever its mass.
          </li>
          <li>
            A projectile is two independent motions at once, steady sideways and accelerating downwards, which makes
            its path a parabola until air resistance couples them.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
