import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { AliasingHeard } from '@/components/Fourier/Sampling/AliasingHeard';
import { WagonWheel } from '@/components/Fourier/Sampling/WagonWheel';
import { SincReconstruction } from '@/components/Fourier/Sampling/SincReconstruction';
import { ZeroPadding } from '@/components/Fourier/Sampling/ZeroPadding';

export const metadata: Metadata = {
  title: 'Sampling and Aliasing | Fourier | MathAtlas',
  description:
    'Hear a tone sampled too slowly fold down to a false pitch, watch a filmed wheel turn backwards, rebuild a signal exactly from its samples with sincs, and see why zero-padding cannot sharpen a spectrum.',
};

const LINK = 'text-module hover:underline';

export default function SamplingAndAliasingPage() {
  return (
    <FourierPageLayout slug="sampling-and-aliasing">
      <PageHeader title="Sampling and Aliasing" theme="purple">
        <p>
          Every digital recording keeps only snapshots: 44,100 numbers a second on a CD, 24 frames a second on film. Between the snapshots, anything could
          have happened. The <strong>sampling theorem</strong> says when nothing is lost: if a signal contains no frequency at or above half the sampling rate,
          its samples determine it completely, and a sum of sinc functions rebuilds it exactly. When the condition fails, fast waves pass themselves off as slow
          ones. That disguise is called <strong>aliasing</strong>, and you can hear it and see it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Tone Sampled Too Slowly"
          theme="purple"
          description={
            <p>
              Raise the tone past half the sampling rate, the <strong>Nyquist frequency</strong>, and the yellow samples start to fit a slower sine better than
              the real one. Play the reconstruction: you hear the slower pitch. The lower chart shows where every frequency lands, folding back and forth like
              a paper strip.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <AliasingHeard />
        </ClientOnly>
        <Formula>
          sin(2π(f + m·f<sub>s</sub>)·n/f<sub>s</sub>) = sin(2πf·n/f<sub>s</sub> + 2πmn) = sin(2πf·n/f<sub>s</sub>) for every whole number m
        </Formula>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Wagon Wheel"
          theme="purple"
          description={
            <p>
              In old Westerns the stagecoach speeds up and its wheels slow, stop and turn backwards. The camera samples the wheel 24 times a second, and a wheel
              with identical spokes looks the same after turning one spoke gap. Set the speed so that each frame moves the spokes just under one gap and the
              eye joins the frames up the short way round.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <WagonWheel />
        </ClientOnly>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Rebuilding a Signal from Its Samples"
          theme="purple"
          description={
            <p>
              Put a sinc function on every sample, scaled by its value. Each sinc is 1 at its own sample and 0 at all the others, so the sum passes through every
              sample. The theorem says more: for a band-limited signal sampled fast enough, the sum is the signal everywhere in between as well.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <SincReconstruction />
        </ClientOnly>
        <Theorem kind="Theorem" name="Whittaker, Kotelnikov, Shannon">
          If x(t) has no frequencies at or above B hertz and is sampled at a rate f<sub>s</sub> &gt; 2B, then for every t, x(t) = Σ<sub>n</sub> x(n/f<sub>s</sub>)·sinc(f
          <sub>s</sub>t − n), where sinc(u) = sin(πu)/(πu).
        </Theorem>
        <Proof>
          <p>
            Sampling multiplies x by a train of spikes 1/f<sub>s</sub> apart, and the transform of a spike train is another spike train, f<sub>s</sub> apart in
            frequency. Multiplying in time is convolving in frequency, so the spectrum of the samples is the spectrum of x repeated every f<sub>s</sub> hertz.
            When f<sub>s</sub> &gt; 2B the copies do not overlap, and cutting out the middle copy with an ideal low-pass filter of cutoff f<sub>s</sub>/2 returns
            the spectrum of x exactly. That filter’s impulse response is a sinc, and filtering the spike train places one sinc on each sample: the formula above.
            When f<sub>s</sub> ≤ 2B the copies overlap; frequencies from neighbouring copies land inside the cut-out band, and they are the aliases.
          </p>
        </Proof>
        <DeepDive title="Who found the sampling theorem" accentColor="purple">
          <p>
            Edmund Taylor Whittaker studied the series Σ x(n)·sinc(t − n) in 1915. Among all the functions through a given set of equally spaced values he
            picked out this one, his “cardinal function”, as the one free of rapid oscillations (“On the functions which are represented by the expansions of the
            interpolation theory”, Proceedings of the Royal Society of Edinburgh). Harry Nyquist, working on telegraphy at
            AT&amp;T, showed in 1928 that a channel of bandwidth B can carry 2B independent pulses a second (“Certain topics in telegraph transmission theory”). In
            the Soviet Union Vladimir Kotelnikov stated and proved the sampling theorem for communications in 1933, and Claude Shannon gave it its best-known form
            in 1949 (“Communication in the presence of noise”, Proceedings of the IRE), remarking that it was already common knowledge among communication
            engineers and citing Nyquist and J. M. Whittaker, E. T. Whittaker’s son. The theorem is now often called the
            Nyquist–Shannon or Whittaker–Kotelnikov–Shannon theorem.
          </p>
          <p>
            The sum of sincs converges slowly, because sinc(u) decays only like 1/u: the terms slider shows how many samples are needed. Real converters use
            shorter, tapered interpolating kernels, and they sample a little faster than twice the top frequency so that a gentle anti-aliasing filter has room to
            work. That is why CD audio uses 44.1 kHz for hearing that ends near 20 kHz.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Zero-Padding Is Not Resolution"
          theme="purple"
          description={
            <p>
              Padding a recording with zeros before the FFT gives more output points, and the spectrum looks smoother. It is tempting to think it is sharper. It
              is not: the zeros add no information. Two tones a few hertz apart stay one hump until the recording itself is long enough.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ZeroPadding />
        </ClientOnly>
        <DeepDive title="Why only a longer recording helps" accentColor="purple">
          <p>
            Recording for T seconds multiplies the signal by a window of length T, which convolves its spectrum with the window’s transform, a hump of width
            about 1/T hertz (twice that for a Hann window). Two tones closer than that merge into one hump. The DFT of the recording samples this smeared spectrum
            at spacing 1/T; padding to k times the length samples the same smeared spectrum at spacing 1/(kT). More samples of a blurred curve do not unblur it.
            This is the time–frequency trade-off of{' '}
            <Link href="/fourier/uncertainty-principle" className={LINK}>
              The Uncertainty Principle
            </Link>{' '}
            in another form. Zero-padding is still useful: it locates a single peak more precisely and lets lengths be rounded up to a power of 2 for the FFT.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A sine at f sampled at rate f<sub>s</sub> gives the same samples as one at f + m·f<sub>s</sub> or m·f<sub>s</sub> − f: frequencies fold into the band from 0 to f<sub>s</sub>/2.</li>
          <li>Above the Nyquist frequency f<sub>s</sub>/2 a tone turns into a lower alias, heard as a false pitch or seen as a wheel turning backwards.</li>
          <li>A band-limited signal sampled faster than twice its top frequency is rebuilt exactly by placing a sinc on each sample.</li>
          <li>Frequency resolution comes from recording time, about 1/T; zero-padding only draws the same spectrum more finely.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/the-dft-and-fft" className={LINK}>
            The DFT and the FFT
          </Link>{' '}
          for the transform of sampled data,{' '}
          <Link href="/fourier/filtering" className={LINK}>
            Filtering
          </Link>{' '}
          for the low-pass filters that prevent aliasing, and <ModuleLink href="/information-theory">Information Theory</ModuleLink> for Shannon’s channel
          capacity.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
