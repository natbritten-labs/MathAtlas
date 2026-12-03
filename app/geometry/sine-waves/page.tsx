import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { StretchAndShift } from '@/components/Geometry/SineWaves/StretchAndShift';
import { ThingsThatGoRound } from '@/components/Geometry/SineWaves/ThingsThatGoRound';
import { UnrollingTheCircle } from '@/components/Geometry/SineWaves/UnrollingTheCircle';

export const metadata: Metadata = {
  title: 'Sine Waves | Geometry and Trigonometry | MathAtlas',
  description:
    'Let a point go round a circle and plot its height against time, and a wave appears. Stretch and shift the sine curve, fit one to the length of the day, and find it in a spring, the tides and a Ferris wheel.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function SineWavesPage() {
  return (
    <GeometryPageLayout slug="sine-waves">
      <PageHeader title="Sine Waves" theme="blue">
        <p>
          Let a point go round a circle and plot its height against time, and a wave appears. The same curve describes a
          swinging pendulum, a vibrating string, alternating current, the length of the day through the year and the rise
          and fall of the tide, because each of them is, in some sense, something going round.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Unrolling the Circle"
          theme="blue"
          description={
            <p>
              Press Play and watch the height of P draw a wave, or turn P by hand, or drag S along the graph. Then turn
              faster to squeeze the wave, and widen the circle to make it taller.
            </p>
          }
        />
        <UnrollingTheCircle />
        <DeepDive title="The circle seen edge-on" accentColor="blue">
          <p>
            Look at a wheel exactly edge-on and a point on its rim seems to move straight up and down, fast through the
            middle and slowing to a stop at the top and bottom. That up-and-down motion, plotted against time, is the sine
            curve: for a circle of radius r turning f times a second, the height is
          </p>
          <p className={FORMULA}>y = r sin(2πft)</p>
          <p>
            Three words describe it. The <strong>period</strong> T is the time for one full turn, after which the wave
            repeats. The <strong>frequency</strong> f = 1/T is the number of turns, or cycles, per second, measured in hertz.
            The <strong>amplitude</strong> is the radius r, the greatest height above the middle. Turning faster raises f
            and shortens T, squeezing the wave along the time axis; a bigger circle stretches it vertically. The horizontal
            position of the point, r cos(2πft), is the same wave started a quarter of a turn earlier.
          </p>
          <p>
            Machines use this in both directions. A crank turns the back-and-forth of a piston into the turning of a wheel,
            as in a steam locomotive, and an eccentric on a turning shaft drives a valve back and forth. A piston driven by
            a crank does not move as an exact sine wave, because its connecting rod tilts as it goes, but the longer the rod
            the closer it comes. See also:{' '}
            <Link href="/fourier/waves" className={LINK}>
              Waves
            </Link>{' '}
            in the Fourier module, where many sine waves are added together to make any repeating shape.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Stretch and Shift"
          theme="blue"
          description={
            <p>
              Move the sliders or drag the handles on the curve and watch the table: what you read off the graph matches
              the formula. In the second panel, choose a place and fit a sine to the length of its days.
            </p>
          }
        />
        <StretchAndShift />
        <DeepDive title="Four numbers, and a sine of any phase" accentColor="blue">
          <p>
            Every sinusoid can be written y = A sin(B(x − C)) + D. D lifts the whole curve, so its midline is y = D. A
            stretches it vertically, so it swings between D − |A| and D + |A|; a negative A turns it upside down. C slides it
            sideways: the wave now starts its rise from the midline at x = C instead of 0. B squeezes it: the sine repeats
            whenever its input grows by 2π, and B(x − C) grows by 2π when x grows by 2π/B. So the period is 2π/B in radians,
            or 360°/B when x is in degrees, and B is the number of cycles in a stretch of 2π.
          </p>
          <p>
            A cosine is not a different curve: cos x = sin(x + π/2), the sine shifted a quarter period to the left. More is
            true. Any combination a sin x + b cos x is a single sine wave of the same period,
          </p>
          <p className={FORMULA}>
            a sin x + b cos x = R sin(x + φ), &nbsp; R = √(a<sup>2</sup> + b<sup>2</sup>)
          </p>
          <p>
            where the angle φ is the direction of the point (a, b) from the origin, so that cos φ = a/R and sin φ = b/R. This
            is the addition formula for sin(x + φ) read backwards. It is what makes the fit in the second panel easy. Finding
            the amplitude and the phase of the best sine directly is awkward, but finding the best a, b and D in a sin x + b
            cos x + D is a straight-line (linear) least-squares problem, solved by three simultaneous equations. The formula
            above then turns a and b into an amplitude and a phase.
          </p>
          <p>
            The day-length curve is close to a sine at moderate latitudes, within a few minutes at Cairo and about eight
            minutes at London, but not exactly one. Towards the polar circles it develops flat shoulders and sharp turns,
            and inside them it is cut off at 24 hours and 0. The model here also leaves out the atmosphere, which bends
            sunlight over the horizon and lengthens real days by several minutes. See also:{' '}
            <Link href="/geometry/trigonometric-identities" className={LINK}>
              Trigonometric Identities
            </Link>
            , for the addition formulas.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Things That Go Round"
          theme="blue"
          description={
            <p>
              Drag the mass and let go, and compare it with the point on the circle beside it. Then add the Moon’s tide to
              the Sun’s and find the spring and neap tides, and ride a Ferris wheel.
            </p>
          }
        />
        <ThingsThatGoRound />
        <DeepDive title="Simple harmonic motion and the tides" accentColor="blue">
          <p>
            A spring pulls back with a force proportional to how far it is stretched, F = −kx. A mass m on it therefore has
            an acceleration proportional to its displacement and opposite to it. A point going round a circle at a steady
            rate has exactly that property in its height, since its acceleration points to the centre, so the mass moves
            like the point’s shadow: x = x<sub>0</sub> cos(ωt) with ω = √(k/m), and period
          </p>
          <p className={FORMULA}>T = 2π√(m/k)</p>
          <p>
            Motion like this is called simple harmonic motion. It does not depend on how far the mass is pulled, which is why
            a spring, a tuning fork or a guitar string keeps its pitch as it fades. A pendulum follows it closely for small
            swings, where the pull back towards the middle is almost proportional to the angle, with T ≈ 2π√(L/g) for a
            length L. For large swings the period grows. See also:{' '}
            <Link href="/classical-mechanics/oscillations" className={LINK}>
              Oscillations
            </Link>{' '}
            in the Classical Mechanics module.
          </p>
          <p>
            The tides are raised by the Moon’s and the Sun’s pull, which stretch the oceans slightly towards and away from
            each body. The Earth turns under these two bulges, so each gives roughly two high tides a day: every 12.42 hours
            for the Moon, which moves on in its orbit while the Earth turns, and every 12 hours for the Sun. The Sun’s effect
            is a little under half the Moon’s. When the two are in step, at new and full moon, their waves add: spring tides.
            A week later they are out of step: neap tides. The cycle repeats every 1 / (1/12 − 1/12.42) hours, about 14.8
            days, half a lunar month.
          </p>
          <p>
            Real tides are far more complicated, shaped by coastlines and the depth of the sea, and they are predicted by
            adding many such waves, each with its own period from astronomy and its own amplitude and phase measured at the
            port. William Thomson, later Lord Kelvin, designed a machine in 1872 that added ten of them mechanically, so
            that a year of tides for a port could be drawn without adding up the waves by hand.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The height of a point going steadily round a circle, plotted against time, is a sine wave.</li>
          <li>In y = A sin(B(x − C)) + D, A sets the amplitude, 2π/B the period, C the shift and D the midline.</li>
          <li>a sin x + b cos x is a single sine wave of amplitude √(a² + b²), which makes fitting one a linear problem.</li>
          <li>Springs, pendulums for small swings, tides and wheels follow sine waves because each is in some sense something going round.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
