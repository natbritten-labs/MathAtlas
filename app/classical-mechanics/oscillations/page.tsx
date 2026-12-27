import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DrivenToResonance } from '@/components/Mechanics/Oscillations/DrivenToResonance';
import { SpringAndPendulum } from '@/components/Mechanics/Oscillations/SpringAndPendulum';
import { TwoPendulumsTalking } from '@/components/Mechanics/Oscillations/TwoPendulumsTalking';

export const metadata: Metadata = {
  title: 'Oscillations and Resonance | Classical Mechanics | MathAtlas',
  description:
    'Almost anything pulled a little way from rest swings with a rhythm of its own. Time a spring and a pendulum, drive a mass through resonance, and couple two pendulums to find the normal modes hidden in their motion.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function OscillationsPage() {
  return (
    <MechanicsPageLayout slug="oscillations">
      <PageHeader title="Oscillations and Resonance" theme="orange">
        <p>
          Pull almost anything a little way from where it rests and let go, and it swings back and forth with a rhythm
          of its own. Push it in time with that rhythm and a small effort builds into a large motion.
        </p>
        <p>That is why a child can be swung high, and how a radio picks one station out of the air.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Spring and Pendulum"
          theme="orange"
          description={
            <p>
              Drag the mass or the bob, let go, and time it. Change the amplitude, the mass, the stiffness, the length
              and the gravity one at a time and see which of them change the period; then release the pendulum from
              150°.
            </p>
          }
        />
        <SpringAndPendulum />
        <DeepDive title="Why a Sine Wave, and Why Almost Anything Swings" accentColor="orange">
          <p>
            A spring pulls back with a force proportional to how far it is stretched, F = −kx. That is Hooke’s law,
            and the minus sign says the force always points towards the rest position. Newton’s second law then gives
          </p>
          <p className={FORMULA}>a = −(k/m) x</p>
          <p>
            In calculus this says that the second derivative of x is −ω<sup>2</sup> times x itself, with ω = √(k/m),
            and the functions with that property are sines and cosines: x = A cos ωt when released from rest at A. The
            velocity is −Aω sin ωt and the acceleration −Aω<sup>2</sup> cos ωt, each a quarter of a cycle ahead of the
            one before. One cycle takes T = 2π/ω = 2π√(m/k), in which A does not appear. The reference circle is the
            same fact in a picture: a point circling at steady angular speed ω has a horizontal position A cos ωt, so
            its shadow is the mass. See also:{' '}
            <Link href="/diff-equations/second-order" className={LINK}>
              Second-Order Equations and Oscillators
            </Link>{' '}
            in Differential Equations.
          </p>
          <p>
            For a pendulum the part of the weight along the arc is −mg sin θ, so the angular acceleration is −(g/l)
            sin θ, with the mass cancelled. For small angles in radians sin θ ≈ θ, and the equation becomes the
            spring’s with g/l in place of k/m: T<sub>0</sub> = 2π√(l/g). At larger angles sin θ falls behind θ, the
            pull back is weaker than a spring’s would be, and the swing takes longer:
          </p>
          <p className={FORMULA}>
            T = T<sub>0</sub> (1 + θ<sub>0</sub>
            <sup>2</sup>/16 + 11θ<sub>0</sub>
            <sup>4</sup>/3072 + …)
          </p>
          <p>
            The exact value is T<sub>0</sub> divided by the arithmetic–geometric mean of 1 and cos(θ<sub>0</sub>/2):
            1.18 T<sub>0</sub> at 90°, 1.76 T<sub>0</sub> at 150°, and without limit as θ<sub>0</sub> approaches 180°.
            Galileo noticed that small swings of different sizes take nearly equal times. The story that he did so
            watching a lamp in Pisa cathedral comes from his pupil and biographer Vincenzo Viviani and is probably
            embellished. Christiaan Huygens built the first pendulum clock in 1656, and in 1659 found the curve along
            which the time really is the same for every amplitude. It is not a circle but a cycloid, the path of a
            point on the rim of a rolling wheel.
          </p>
          <p>
            Why does so much else behave this way? Near any stable equilibrium the potential energy has a valley, and
            close to its bottom almost any smooth valley looks like a parabola. A parabola is the potential energy of
            a spring. So bridges, molecules, guitar strings and planets nudged from their orbits all oscillate, for
            small disturbances, like a mass on a spring. See also:{' '}
            <Link href="/classical-mechanics/work-and-energy" className={LINK}>
              Work and Energy
            </Link>{' '}
            (Reading the Hill).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Driven to Resonance"
          theme="orange"
          description={
            <p>
              Move the drive frequency through the natural frequency and watch the swing grow and shrink, then press
              Sweep to draw the whole curve. The other tabs let you pluck the mass and watch it die away, and push a
              swing in or out of time.
            </p>
          }
        />
        <DrivenToResonance />
        <DeepDive title="The Resonance Curve and the Meaning of Q" accentColor="orange">
          <p>
            Add friction proportional to speed and move the support by s = D cos ωt. The equation of motion is
          </p>
          <p className={FORMULA}>
            a = −ω<sub>0</sub>
            <sup>2</sup>(x − s) − γv
          </p>
          <p>
            Its solution has two parts. The <em>transient</em> is the oscillator’s own free motion, whose size falls as
            e<sup>−γt/2</sup>; it depends on how you started and is soon forgotten. What remains is the{' '}
            <em>steady state</em>, x = A cos(ωt − δ), at the frequency of the drive, not the oscillator’s own:
          </p>
          <p className={FORMULA}>
            A = Dω<sub>0</sub>
            <sup>2</sup> / √((ω<sub>0</sub>
            <sup>2</sup> − ω<sup>2</sup>)<sup>2</sup> + γ<sup>2</sup>ω<sup>2</sup>), &nbsp;&nbsp; tan δ = γω/(ω
            <sub>0</sub>
            <sup>2</sup> − ω<sup>2</sup>)
          </p>
          <p>
            The lag δ climbs from 0 to 180°, and it is exactly 90° at ω = ω<sub>0</sub> whatever the damping. A quarter
            cycle behind in position means in step in velocity, so there the push always acts along the motion, and the
            power absorbed is greatest. The amplitude peaks slightly lower, at √(ω<sub>0</sub>
            <sup>2</sup> − γ<sup>2</sup>/2), a difference too small to see when the damping is light.
          </p>
          <p>
            One number, the <em>quality factor</em> Q = ω<sub>0</sub>/γ, describes the whole picture. When the damping is light it is the height
            of the resonance peak compared with the response to slow shaking; the natural frequency divided by the
            width of the peak at half power; the energy stored over the energy lost in each radian of the oscillation; and a measure of how long the thing rings, since the amplitude falls
            to 1/e after about Q/π oscillations. A peak can be tall and narrow or low and broad, but a system
            with a sharp peak always takes a long time to settle. With γ = 2ω<sub>0</sub>, or Q = ½, ringing stops altogether:
            this is <em>critical damping</em>, the quickest return with no overshoot.
          </p>
          <p>
            Resonance is everywhere because oscillators are. The curve you swept is the same one, with the letters
            changed, for a radio’s tuning circuit, for an atom absorbing light and for the nuclei in an MRI scanner.
            And since any repeating push can be written as a sum of sines, knowing the response to each sine is enough
            to know the response to all of them. See also:{' '}
            <ModuleLink href="/fourier/fourier-series">Fourier Series</ModuleLink>
            ,{' '}
            <Link href="/diff-equations/pushing-back" className={LINK}>
              Resonance: Towers and Bridges
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two Pendulums Talking"
          theme="orange"
          description={
            <p>
              Drag one pendulum aside, let go, and watch the other steal its motion and hand it back. Then start them
              together, start them opposite, and open the row of masses to see the same idea become a wave.
            </p>
          }
        />
        <TwoPendulumsTalking />
        <DeepDive title="Normal Modes" accentColor="orange">
          <p>
            Let x<sub>1</sub> and x<sub>2</sub> be the sideways displacements of two equal bobs. Each is pulled towards
            its own rest position, and the spring pulls each towards the other:
          </p>
          <p className={FORMULA}>
            a<sub>1</sub> = −(g/l) x<sub>1</sub> − (k/m)(x<sub>1</sub> − x<sub>2</sub>), &nbsp;&nbsp; a<sub>2</sub> =
            −(g/l) x<sub>2</sub> − (k/m)(x<sub>2</sub> − x<sub>1</sub>)
          </p>
          <p>
            Neither equation can be solved without the other. But add them, and the spring disappears: x<sub>1</sub> + x
            <sub>2</sub> swings at ω<sub>1</sub> = √(g/l). Subtract them, and x<sub>1</sub> − x<sub>2</sub> swings at ω
            <sub>2</sub> = √(g/l + 2k/m). In these two combinations the pendulums do not influence each other at all.
            They are the <em>normal modes</em>, and every motion is a sum of them. In matrix language the accelerations
            are a symmetric matrix times the displacements; its eigenvectors are the shapes of the modes and its
            eigenvalues are −ω<sup>2</sup>. That works for any number of coupled oscillators: N of them have N modes.
            See also:{' '}
            <Link href="/linear-algebra/eigenvectors" className={LINK}>
              Eigenvectors &amp; Eigenvalues
            </Link>
            .
          </p>
          <p>
            Two sines of slightly different frequency drift in and out of step, and their sum swells and fades once
            every 2π/(ω<sub>2</sub> − ω<sub>1</sub>): these are <em>beats</em>, the same effect as the throb of two
            nearly matched tuning forks. Pulling aside one of two identical pendulums starts both modes with equal
            size, so half a beat later they cancel completely on that pendulum and all the energy has crossed. When the
            pendulums differ the modes are lopsided, the cancellation is never complete, and some of the energy stays
            at home.
          </p>
          <p>
            In a row of N masses the modes are standing waves with 1, 2, … N humps, at frequencies 2√(k/m)
            sin(jπ/2(N + 1)). A travelling pulse is a sum of them. With more and more masses the row becomes a string,
            and oscillation becomes wave motion. See also:{' '}
            <Link href="/quantum-field-theory/fields-from-oscillators" className={LINK}>
              From Oscillators to Fields
            </Link>
            ,{' '}
            <ModuleLink href="/fourier/vibrating-strings-and-drums">Vibrating Strings and Drums</ModuleLink>
            . The atoms in a molecule vibrate in normal modes too, and infrared spectroscopy identifies molecules by
            the frequencies of those modes.
          </p>
          <p>
            In 1665 Huygens, ill in bed, noticed that two pendulum clocks hung from a common beam always fell into
            step, swinging in opposite directions. That is <em>synchronisation</em>, and it is a different effect. It
            needs friction and a source of energy, here the clocks’ driving weights, and it settles to one rhythm and
            stays there. The pendulums in this demo have neither, and they go on trading energy for ever.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            A force that points back to rest and grows in proportion to the displacement gives a sine wave, with a
            period, 2π√(m/k) for a spring, that does not depend on the amplitude.
          </li>
          <li>
            A pendulum’s period, 2π√(l/g), ignores its mass, and ignores its amplitude only while the swing is small.
          </li>
          <li>
            Driven at its natural frequency, an oscillator lags by a quarter cycle and builds up to about Q times the
            drive; light damping means a tall, narrow peak.
          </li>
          <li>
            Coupled oscillators have normal modes, motions at a single frequency, and everything else they do is those
            modes added together.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
