import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { TwoTones } from '@/components/Fourier/Waves/TwoTones';
import { StandingWaves } from '@/components/Fourier/Waves/StandingWaves';
import { HarmonicTones } from '@/components/Fourier/Waves/HarmonicTones';

export const metadata: Metadata = {
  title: 'Waves | Fourier | MathAtlas',
  description:
    'Set the amplitude, frequency and phase of two sine waves and hear their sum: beats, constructive and destructive interference, standing waves made from two travelling waves, and instrument tones built from harmonics.',
};

const LINK = 'text-module hover:underline';

export default function WavesPage() {
  return (
    <FourierPageLayout slug="waves">
      <PageHeader title="Waves" theme="purple">
        <p>
          A sine wave is described by three numbers: how high it swings (its <strong>amplitude</strong>), how many times a second it repeats (its{' '}
          <strong>frequency</strong>) and where in its cycle it starts (its <strong>phase</strong>). Sound, light, a plucked string and the tide are all made of
          such waves, and when two of them meet they simply add. That one fact, <strong>superposition</strong>, explains beats, interference and standing waves,
          and it is the reason Fourier analysis works: if waves add, a complicated signal can be taken apart into the sine waves that were added to make it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Waves, Added"
          theme="purple"
          description={
            <p>
              Set the frequency, amplitude and phase of two waves, violet and amber, and watch their sum in white. Make the frequencies close and the sum
              swells and fades: beats. Make them equal and the phase decides everything, from double the height to silence. Press play to hear it.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <TwoTones />
        </ClientOnly>
        <Formula>
          sin a + sin b = 2 sin((a + b)/2) cos((a − b)/2)
        </Formula>
        <p className="text-sm text-muted-foreground">
          Applied to sin 2πf<sub>1</sub>t + sin 2πf<sub>2</sub>t, the identity gives a tone at the average frequency multiplied by a slow cosine at half the
          difference. Its size peaks |f<sub>1</sub> − f<sub>2</sub>| times a second, and those are the beats you hear. See{' '}
          <ModuleLink href="/geometry/trigonometric-identities">Trigonometric Identities</ModuleLink> for where the identity comes from.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Standing Waves Are Two Travelling Waves"
          theme="purple"
          description={
            <p>
              A wave running right (violet) meets one running left (amber). When the leftward wave is weaker, the sum still drifts. Turn it up to equal strength
              and the sum stops travelling: it swings in place between fixed points, the green nodes. Tie a string at both ends and only the wavelengths that fit
              survive.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <StandingWaves />
        </ClientOnly>
        <DeepDive title="The vibrating-string debate" accentColor="purple">
          <p>
            In 1747 Jean le Rond d’Alembert wrote down the wave equation for a vibrating string and solved it: any shape that moves rigidly to the right, plus any
            that moves rigidly to the left, is a solution. That is exactly the picture in the demo. Leonhard Euler agreed, and argued that the shapes could be
            any curves at all, even ones with corners, like a plucked string.
          </p>
          <p>
            In 1753 Daniel Bernoulli offered a different answer from the physics of sound: every motion of the string is a sum of its standing waves, the
            harmonics sin(nπx/L) cos(nπct/L), each sounding its own overtone. Euler and d’Alembert both objected. A sum of smooth sines, they thought, could not
            make a plucked string’s corner, so Bernoulli’s solutions could not be the general ones. The argument, which drew in Lagrange too, was never settled
            in their lifetimes. It turned on what a “function” is, and it was reopened by Joseph Fourier in 1807, who claimed that Bernoulli had been right after
            all. See <Link href="/fourier/fourier-series" className={LINK}>Fourier Series</Link> for how that claim was made precise.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Tones Built from Harmonics"
          theme="purple"
          description={
            <p>
              A note played on an instrument is not one sine but a stack of them at whole-number multiples of the lowest, the fundamental. The recipe, how
              much of each harmonic, is what makes a clarinet sound different from a violin. Pick a recipe or drag the bars to make your own, then listen.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <HarmonicTones />
        </ClientOnly>
        <DeepDive title="Why strings and pipes make harmonics, and bells do not" accentColor="purple">
          <p>
            A string tied at both ends can only hold standing waves with a whole number of half-wavelengths along it, as the standing-wave demo shows. Their
            frequencies are f, 2f, 3f and so on, because the wave speed is the same for all of them. Plucking excites many at once: a string plucked at a point
            a fifth of the way along has no fifth, tenth or fifteenth harmonic, since those modes have a node exactly where the finger was. The amplitudes in the
            plucked recipe are computed from that triangle shape.
          </p>
          <p>
            A pipe closed at one end, which is roughly what a clarinet is, needs a node of air motion at the closed end and an antinode at the open one, which
            allows only odd multiples of the fundamental. A bell is a shell, not a line, and its modes are not whole-number multiples of anything; bell founders
            tune the lowest few by shaving metal from the inside, aiming for ratios near 0.5, 1, 1.2, 1.5 and 2.
          </p>
          <p>
            The ear’s sense of pitch follows the repetition rate of the waveform, not the strongest partial: a tone made of the 2nd to 6th harmonics of 110 Hz,
            with no 110 Hz in it at all, is still heard at 110 Hz. This “missing fundamental” is why a small loudspeaker can still play a bass line.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A sine wave is A sin(2πft + φ): amplitude, frequency and phase are all it takes to describe one.</li>
          <li>Waves add. Two close frequencies beat |f₁ − f₂| times a second; two equal ones interfere, adding to anything from a₁ + a₂ down to |a₁ − a₂|.</li>
          <li>Two equal waves running in opposite directions make a standing wave, with nodes half a wavelength apart that never move.</li>
          <li>A string or pipe vibrates in harmonics at whole-number multiples of a fundamental, and the mix of harmonics is the instrument’s sound.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link href="/fourier/complex-exponentials" className={LINK}>Complex Exponentials</Link> for waves as turning arrows,{' '}
          <Link href="/fourier/fourier-series" className={LINK}>Fourier Series</Link> for taking any repeating wave apart into its harmonics,{' '}
          <Link href="/fourier/vibrating-strings-and-drums" className={LINK}>Vibrating Strings and Drums</Link> for the wave equation itself,{' '}
          <ModuleLink href="/geometry/sine-waves">Sine Waves</ModuleLink> for the sine as a circle unrolled, and{' '}
          <ModuleLink href="/classical-mechanics/oscillations">Oscillations</ModuleLink> for where the sine comes from in mechanics.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
