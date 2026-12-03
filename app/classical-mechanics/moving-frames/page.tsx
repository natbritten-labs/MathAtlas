import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { OnTheRoundabout } from '@/components/Mechanics/Frames/OnTheRoundabout';
import { TheEarthTurnsUnderneath } from '@/components/Mechanics/Frames/TheEarthTurnsUnderneath';
import { TheSameLawsOnATrain } from '@/components/Mechanics/Frames/TheSameLawsOnATrain';

export const metadata: Metadata = {
  title: 'Moving and Spinning Frames | Classical Mechanics | MathAtlas',
  description:
    'The laws of mechanics are the same on a steadily moving train and different on a roundabout. Throw a ball in a carriage, meet the centrifugal and Coriolis forces on a spinning platform, and watch the Earth turn under a Foucault pendulum.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function MovingFramesPage() {
  return (
    <MechanicsPageLayout slug="moving-frames">
      <PageHeader title="Moving and Spinning Frames" theme="orange">
        <p>
          There is no such thing as <em>the</em> description of a motion, only a description from somewhere. From a
          train at steady speed, the laws of mechanics are exactly the same as they are on the platform.
        </p>
        <p>From a roundabout they are not, and forces appear that nothing is exerting.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Same Laws on a Train"
          theme="orange"
          description={
            <p>
              Throw the ball in the carriage and watch the same throw from three places, then move the third observer’s
              speed and see what changes. In the other tabs, collide two carts and then brake the train.
            </p>
          }
        />
        <TheSameLawsOnATrain />
        <DeepDive title="Inertial Frames and Galileo’s Ship" accentColor="orange">
          <p>
            In the <em>Dialogue Concerning the Two Chief World Systems</em> (1632), Galileo asks the reader to go below
            decks on a large ship with some butterflies, a bowl of fish and a bottle dripping into a vessel beneath it.
            Let the ship move as fast as you like, so long as the motion is smooth, and nothing in the cabin betrays it:
            the drops still fall into the vessel and the butterflies do not pile up at the stern. A frame in which a body
            left alone keeps a constant velocity is called <em>inertial</em>, and any frame moving at a constant velocity
            relative to an inertial one is inertial too.
          </p>
          <p>
            If the train moves at velocity <strong>u</strong> and the clocks agree, the two descriptions are related by
            the <em>Galilean transformation</em>:
          </p>
          <p className={FORMULA}>
            <strong>r</strong>′ = <strong>r</strong> − <strong>u</strong>t, &nbsp;&nbsp; <strong>v</strong>′ ={' '}
            <strong>v</strong> − <strong>u</strong>, &nbsp;&nbsp; <strong>a</strong>′ = <strong>a</strong>
          </p>
          <p>
            Differentiating once subtracts a constant; differentiating again removes it, which is why accelerations agree. The
            momentum total of any collection of bodies changes by −M<strong>u</strong>, the same before and after a
            collision, so if one observer finds it conserved they all do. The kinetic energy changes by −
            <strong>u</strong> · <strong>P</strong> + ½Mu<sup>2</sup>, which is also the same before and after, so
            everyone agrees on the energy lost. If the frame itself accelerates at <strong>A</strong>, then{' '}
            <strong>a</strong>′ = <strong>a</strong> − <strong>A</strong>, and F = ma can be rescued only by adding a
            force −m<strong>A</strong> to every body.
          </p>
          <p>
            All this is extremely accurate for trains and not exactly right for anything: close to the speed of light,
            velocities do not simply add, because clocks and lengths do not agree between frames. What survives is
            Galileo’s principle, that steady motion cannot be detected from inside. See also:{' '}
            <Link href="/relativity" className={LINK}>
              Relativity
            </Link>
            . A uniformly accelerating frame holds another clue. The force −m<strong>A</strong> is proportional to mass,
            exactly as weight is, so inside the braking carriage it is as if gravity had tilted: the strap points along
            the new “down”. From 1907 Einstein took that resemblance as a principle, that a uniform acceleration cannot be
            told apart from a uniform gravitational field, and it became the seed of general relativity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="On the Roundabout"
          theme="orange"
          description={
            <p>
              Drag in either picture to throw a ball across the turning platform, and compare the straight line on the
              left with the curve on the right. Then reverse the rotation, and try the ball at rest and the person
              standing still.
            </p>
          }
        />
        <OnTheRoundabout />
        <DeepDive title="Centrifugal and Coriolis" accentColor="orange">
          <p>
            Let the platform turn at constant angular velocity <strong>ω</strong>. A body’s velocity on the ground is its
            velocity on the platform plus the platform’s own, <strong>v</strong> = <strong>v</strong>
            <sub>rot</sub> + <strong>ω</strong> × <strong>r</strong>. Taking the rate of change of that, and remembering
            that the platform’s axes are turning too, gives
          </p>
          <p className={FORMULA}>
            <strong>a</strong>
            <sub>rot</sub> = <strong>a</strong> − 2<strong>ω</strong> × <strong>v</strong>
            <sub>rot</sub> − <strong>ω</strong> × (<strong>ω</strong> × <strong>r</strong>)
          </p>
          <p>
            The last term points away from the axis and has size ω<sup>2</sup>r: the <em>centrifugal</em> acceleration.
            The middle one, −2<strong>ω</strong> × <strong>v</strong>
            <sub>rot</sub>, is named after Gaspard-Gustave de Coriolis, who published it in 1835 in a study of rotating
            machines. It is always at right angles to the velocity, so it turns a moving body without speeding it up or
            slowing it down, and it vanishes for a body at rest on the platform. Its 2 comes from two equal effects:
            walking outward carries you to where the platform moves faster, and meanwhile your outward direction is itself
            being turned.
          </p>
          <p>
            Two signs give a fictitious force away. It is proportional to the mass of the body, so that everything left
            alone accelerates alike. And it has no third-law partner: ask what exerts the centrifugal force, and what
            feels the equal and opposite one, and there is no answer. Real forces, such as the friction under the
            person’s shoes, have both and are the same in every frame. (See also{' '}
            <Link href="/classical-mechanics/rotation" className={LINK}>
              Rotation and Angular Momentum
            </Link>
            , where cutting the string sends the ball off along the tangent and not outward.) “Fictitious” does not mean
            useless: engineers and meteorologists work in turning frames every day, because the machine or the planet
            stands still there.
          </p>
          <p>
            A rotating space station puts the centrifugal force to work. For 1 g at the floor, ω<sup>2</sup>r = g: at a
            radius of 100 m that needs 0.313 rad/s, or 2.99 turns a minute, and at 10 m it needs 9.46. The floor really
            does push on your feet, but it is not quite like gravity. Drop a ball from 1.5 m in the 100 m station and,
            seen from outside, it moves in a straight line while the floor turns beneath it; seen from inside, it lands
            about 18 cm behind where you expected, on the side away from the spin. In the 10 m station it misses by 65 cm.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Earth Turns Underneath"
          theme="orange"
          description={
            <p>
              We live on a roundabout that turns once a day. Move the pendulum from the pole to the equator and measure how
              fast its plane turns; then make a storm, drop a stone, fire a shell and push a puck.
            </p>
          }
        />
        <TheEarthTurnsUnderneath />
        <DeepDive title="Why the Sine of the Latitude" accentColor="orange">
          <p>
            The Earth turns once relative to the stars in a <em>sidereal day</em> of 23 h 56 min, a little less than the
            24 hours from noon to noon because it is also going round the Sun. That is an angular velocity of 7.292 ×
            10<sup>−5</sup> rad/s, or 15.04° an hour. Angular velocity is a vector along the axis. At latitude φ its part
            along the local vertical is Ω sin φ, and that part turns the floor about the upright, like a roundabout. The
            rest, Ω cos φ, points north along the floor and tips the floor eastward without turning it, and the pendulum,
            held upright by gravity, pays it almost no attention. So the plane of swing turns at Ω sin φ relative to the
            floor, clockwise in the north: in Paris 11.33° an hour, a full turn in 31.8 hours. Writing the small swings
            with a Coriolis term gives the same rate. See also the same factor of 2Ω sin φ, called f, in all of the other
            panels.
          </p>
          <p>
            Léon Foucault’s pendulum of 1851 made the Earth’s rotation visible in a room, with no reference to the sky.
            By then astronomers no longer doubted it, and the eastward fall of dropped stones had been measured several times
            before, with difficulty; but here anyone could stand and watch the floor turn. The eastward deflection is{' '}
            ⅓Ωgt<sup>3</sup> cos φ, with t the time of fall: 2.2 cm from 100 m at the equator.
          </p>
          <p>
            Where is the centrifugal force in all this? It is already in what we call down. At the equator it amounts to
            Ω<sup>2</sup>R = 0.034 m/s<sup>2</sup>, about a third of one per cent of gravity. Over geological time the
            Earth has yielded to it, and is 21 km farther from centre to surface at the equator than at the poles. A
            plumb line and a level sea both follow the combined pull, so a puck at rest on a level surface stays at rest.
            Measured g is 0.052 m/s<sup>2</sup> less at the equator than at the poles; the bulge accounts for the part
            that the centrifugal term does not.
          </p>
          <p>
            Above the layer of air slowed by the ground, the wind settles almost into balance, with the pull towards low pressure
            cancelled by the Coriolis effect; this <em>geostrophic</em> wind blows along the lines of equal pressure
            instead of across them. See also:{' '}
            <Link href="/fluids/applications" className={LINK}>
              Fluids
            </Link>
            . What decides whether the rotation matters is the time available. The Coriolis effect turns a moving thing
            through an angle of about 2Ω sin φ times the duration: some 295° in the 14 hours air takes to cross a storm at
            10 m/s, and less than a fiftieth of a degree in the three seconds water takes to cross a sink.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            Between frames in steady motion velocities differ by the frame’s own velocity, accelerations and forces are
            the same, and no experiment inside can reveal the motion.
          </li>
          <li>
            In an accelerating frame F = ma needs an extra force −ma that nothing exerts: it is proportional to mass and
            has no third-law partner.
          </li>
          <li>
            On a turning platform the extra forces are centrifugal, mω<sup>2</sup>r outward, and Coriolis, 2mωv at right
            angles to the motion; from the ground the same ball goes straight.
          </li>
          <li>
            The Earth’s floor turns at 15.04° an hour times the sine of the latitude: enough to swing a pendulum’s plane
            and to spin a storm, and far too little to steer a sink.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
