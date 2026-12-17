import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { FilterLab } from '@/components/Fourier/Filtering/FilterLab';
import { FilterDesign } from '@/components/Fourier/Filtering/FilterDesign';
import { Denoise } from '@/components/Fourier/Filtering/Denoise';
import { Equaliser } from '@/components/Fourier/Filtering/Equaliser';

export const metadata: Metadata = {
  title: 'Filtering | Fourier | MathAtlas',
  description:
    'Hear low-, high- and band-pass filters on synthesised sounds, design a real filter and watch an ideal one ring, pull a chord out of white noise, and shape a mix with an eight-band equaliser.',
};

const LINK = 'text-module hover:underline';

export default function FilteringPage() {
  return (
    <FourierPageLayout slug="filtering">
      <PageHeader title="Filtering" theme="purple">
        <p>
          A filter keeps some frequencies and removes others. In the Fourier picture it could not be simpler: multiply the spectrum by a gain curve, 1 where you
          want to keep things and 0 where you don’t. Everything interesting comes from the fact that sharp choices in frequency have costs in time. A perfect
          cutoff makes every sudden change ring, a filter that responds instantly cannot be sharp, and noise that shares frequencies with the signal cannot be
          filtered out at all.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Low, High and Band"
          theme="purple"
          description={
            <p>
              Pick a sound and a filter, slide the cutoff, and listen. The faint blue curve is the spectrum before filtering, the bright one after, and the amber
              line the filter’s gain.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <FilterLab />
        </ClientOnly>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why the Ideal Filter Rings"
          theme="purple"
          description={
            <p>
              The ideal low-pass filter’s impulse response is a sinc that never ends. A real filter must stop somewhere. Cut the sinc off abruptly and you get the
              Gibbs overshoot, approaching 9% as the filter gets longer; taper it with a window and the leaks shrink. Then try few taps against many.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <FilterDesign />
        </ClientOnly>
        <Formula>
          h[n] = (2f<sub>c</sub>/f<sub>s</sub>)·sinc(2f<sub>c</sub>(n − M)/f<sub>s</sub>)·w[n], &nbsp; n = 0, 1, …, 2M
        </Formula>
        <DeepDive title="Two trade-offs, one principle" accentColor="purple">
          <p>
            A filter’s frequency response is the Fourier transform of its taps, so multiplying the ideal sinc by a window w convolves the brick wall with the
            window’s transform. That transform has a central lobe, which widens the cutoff into a transition band, and sidelobes, which leak into the stop band.
            Plain truncation (a rectangular window) has the narrowest lobe and the worst sidelobes: its filters leak only about 21 dB down. Filters made with
            the Hann, Hamming and Blackman windows leak about 44, 53 and 75 dB down, the demo’s numbers, at the price of a wider transition.
          </p>
          <p>
            The overshoot on a jump is a separate matter: it depends on how sharp the cutoff is, not on the window. A long filter of any window has a sharp
            cutoff and rings by close to 9%, exactly the Gibbs phenomenon of{' '}
            <Link href="/fourier/convergence-and-gibbs" className={LINK}>
              Convergence and the Gibbs Phenomenon
            </Link>
            , because a filtered jump is a partial sum of its Fourier series. A short filter has a gentle cutoff and does not ring. Sharp in frequency means long
            and ringing in time; that is{' '}
            <Link href="/fourier/uncertainty-principle" className={LINK}>
              The Uncertainty Principle
            </Link>{' '}
            again.
          </p>
          <p>
            The windows carry names: Julius von Hann, an Austrian meteorologist, smoothed weather data with the raised cosine; Richard Hamming tuned it to
            cancel the first sidelobe; Ralph Blackman’s window appears in Blackman and Tukey’s 1958 book on measuring power spectra. Filters with feedback
            (IIR filters, such as Stephen Butterworth’s design of 1930) reach a sharp cutoff with far fewer coefficients, at the price of phase distortion.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Pulling a Chord out of Noise"
          theme="purple"
          description={
            <p>
              White noise spreads evenly over every frequency; a chord concentrates its energy in a few peaks. That difference is all a denoiser has to work with.
              Compare a moving average, a low-pass filter and spectral gating, and watch the signal-to-noise ratio.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <Denoise />
        </ClientOnly>
        <DeepDive title="What filtering cannot do" accentColor="purple">
          <p>
            A linear filter scales each frequency by a fixed gain, so wherever the noise and the signal share a frequency it scales both alike. The best possible
            linear filter for a known signal spectrum S and noise spectrum N has gain S/(S + N) at each frequency; this is the Wiener filter, from Norbert
            Wiener’s wartime work published in 1949. Spectral gating is not linear: it decides bin by bin, which is why it can beat any fixed filter here, and why
            pushing it too hard produces the warbling “musical noise” familiar from over-processed recordings.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="An Equaliser"
          theme="purple"
          description={
            <p>
              A graphic equaliser is a filter you draw: eight gains, one per band, joined into a smooth curve. Boost the bass, cut the treble, or squeeze the sound
              into the telephone band and hear how much survives.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <Equaliser />
        </ClientOnly>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Filtering multiplies a spectrum by a gain curve; in time it is convolution with the filter’s impulse response.</li>
          <li>The ideal brick-wall filter has an endless sinc response and rings by about 9% on every jump: the Gibbs phenomenon.</li>
          <li>Windows trade a wider transition for far less leakage; only a gentler cutoff stops the ringing.</li>
          <li>A filter can only remove noise at frequencies where the signal is weak; nonlinear methods such as spectral gating decide bin by bin.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/convolution" className={LINK}>
            Convolution
          </Link>{' '}
          for filtering in time,{' '}
          <Link href="/fourier/audio-visualization" className={LINK}>
            Seeing Sound
          </Link>{' '}
          for the spectra of real sounds, and <ModuleLink href="/electromagnetism/em-waves">Electromagnetic Waves</ModuleLink> for the radio tuner, a band-pass
          filter in hardware.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
