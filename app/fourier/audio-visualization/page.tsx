import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { LiveSpectrogram } from '@/components/Fourier/SeeingSound/LiveSpectrogram';
import { ChordPeaks } from '@/components/Fourier/SeeingSound/ChordPeaks';
import { VowelsAndPitch } from '@/components/Fourier/SeeingSound/VowelsAndPitch';

export const metadata: Metadata = {
  title: 'Seeing Sound | Fourier | MathAtlas',
  description:
    'A live spectrogram of built-in sounds or your microphone, chords read back from the peaks of their spectra, vowels as harmonics under formant envelopes, and pitch found by autocorrelation and the harmonic product spectrum.',
};

const LINK = 'text-module hover:underline';

export default function SeeingSoundPage() {
  return (
    <FourierPageLayout slug="audio-visualization">
      <PageHeader title="Seeing Sound" theme="purple">
        <p>
          Your ear is a frequency analyser. The cochlea is a coiled tube whose membrane responds to high frequencies at one end and low ones at the other, so what
          reaches the brain is closer to a spectrum than to a waveform. A spectrogram does the same with Fourier transforms of short slices of sound, laid side by
          side: time runs across, frequency runs up, and loudness is colour. In it a whistle is a line, a sung note is a comb, a chord is several combs and a
          vowel is a comb with bright bands across it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Spectrogram"
          theme="purple"
          description={
            <p>
              Press Play to draw one of the built-in sounds as you hear it, or let the page use your microphone and see your own voice. The microphone switches on
              only when you press its button and your browser asks you. Nothing is recorded or sent: each slice is analysed in this page and discarded. The yellow
              dots are the pitch, found by autocorrelation.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <LiveSpectrogram />
        </ClientOnly>
        <DeepDive title="The short-time Fourier transform" accentColor="purple">
          <p>
            A spectrogram is the short-time Fourier transform: multiply the signal by a window w that is non-zero for a short time around t, and take the Fourier
            transform of that slice. Repeat for t a little later. Each slice gives one column. The window here is a Hann window, sin² over 1024 samples, about 46
            milliseconds, which tapers the slice to zero at both ends so the cut does not add false high frequencies.
          </p>
          <p>
            The window length sets a trade-off. A long window gives fine frequency detail but blurs anything that changes quickly; a short window catches fast
            changes but smears frequencies. No window does both, for the reason explained in{' '}
            <Link href="/fourier/uncertainty-principle" className={LINK}>
              The Uncertainty Principle
            </Link>
            . The first machine to draw spectrograms, the sound spectrograph, was built at Bell Telephone Laboratories during the Second World War and described
            by Koenig, Dunn and Lacy in 1946.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Chords Are Sums of Peaks"
          theme="purple"
          description={
            <p>
              Each note is a fundamental and its harmonics, so a chord’s spectrum is a set of peaks. Pick notes on the keyboard and a timbre. The spectrum is
              computed from the sound itself, and the page reads the notes back from the peaks alone.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ChordPeaks />
        </ClientOnly>
        <DeepDive title="Shared harmonics, consonance and equal temperament" accentColor="purple">
          <p>
            Two notes an octave apart, at f and 2f, share every second harmonic of the lower one. A fifth, at f and 3f/2, shares every third harmonic. Hermann von
            Helmholtz argued in 1863, in <em>On the Sensations of Tone</em>, that intervals sound smooth when their harmonics coincide and rough when harmonics fall
            close but not together, beating against each other.
          </p>
          <p>
            A keyboard tuned in equal temperament puts each semitone at the ratio 2<sup>1/12</sup>, so its fifth is 2<sup>7/12</sup> ≈ 1.4983 instead of 1.5,
            about 2 cents flat, and its major third is 2<sup>4/12</sup> ≈ 1.2599 instead of 5/4, about 14 cents sharp. That is why the third harmonic of C and the
            second of G nearly coincide in the demo, while the fifth harmonic of C and the fourth of E miss slightly.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Vowels and Pitch"
          theme="purple"
          description={
            <p>
              Your voice makes a buzz with harmonics at every multiple of its pitch; your mouth and throat then lift some frequency bands, the formants, and the
              pattern of formants is the vowel. Choose a vowel and a pitch. Then remove the fundamental entirely and see whether the pitch detectors notice.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <VowelsAndPitch />
        </ClientOnly>
        <DeepDive title="Finding the pitch" accentColor="purple">
          <p>
            <strong>Autocorrelation</strong> compares the sound with itself shifted by τ: r(τ) = Σ x(n) x(n + τ). A sound that repeats every T seconds matches
            itself at τ = T, 2T, …, so the first strong peak gives the period and the pitch is 1/T. It needs nothing at the fundamental frequency itself, only
            repetition, which is why it usually hears the missing fundamental as the ear does; when one harmonic dominates it can lock on to that instead, as the demo shows for some vowels. The Wiener–Khinchin theorem says r is the inverse Fourier transform of the
            power spectrum, so it can be computed with two FFTs.
          </p>
          <p>
            <strong>The harmonic product spectrum</strong> multiplies the spectrum by copies of itself squeezed by factors 2, 3 and 4. Harmonics at f<sub>0</sub>,
            2f<sub>0</sub>, 3f<sub>0</sub> and 4f<sub>0</sub> all land on f<sub>0</sub>, and the product peaks there. Because the product includes the
            fundamental’s own bin, it fails when that bin is empty and reports the octave above, as the demo shows. Both methods are decades old and still in
            use in tuners and speech software.
          </p>
          <p>
            The ear’s ability to hear a pitch with no energy at it was studied by August Seebeck in the 1840s and is why a small loudspeaker that cannot produce
            a deep bass note still seems to play it. The formant frequencies in the demo are from Gordon Peterson and Harold Barney’s 1952 study at Bell Labs,
            in which 76 men, women and children read ten words of the form h-vowel-d.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="The Source–Filter Model" theme="purple" />
        <Theorem kind="Model" name="Fant, 1960">
          A voiced sound is a periodic source filtered by the vocal tract, so its spectrum is the source’s harmonic comb multiplied by the tract’s smooth gain:
        </Theorem>
        <Formula>
          S(f) = G(f) · Σ<sub>k≥1</sub> a<sub>k</sub> δ(f − k f<sub>0</sub>)
        </Formula>
        <p className="text-sm text-muted-foreground">
          The pitch f<sub>0</sub> sets where the comb’s teeth are; the gain G, with its formant peaks, sets their heights. Speaking changes G many times a second
          while the pitch changes slowly, which is what the vowels in the spectrogram show.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A spectrogram is a row of short Fourier transforms: time across, frequency up, loudness as colour.</li>
          <li>A pitched note is a comb of harmonics; a chord is several combs, and its notes can be read back from the peaks.</li>
          <li>Vowels are set by formants, bands the vocal tract lifts, independently of pitch.</li>
          <li>Autocorrelation finds pitch from repetition and hears the missing fundamental; the harmonic product spectrum can jump an octave when it is absent.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/waves" className={LINK}>
            Waves
          </Link>{' '}
          for harmonics and timbre,{' '}
          <Link href="/fourier/uncertainty-principle" className={LINK}>
            The Uncertainty Principle
          </Link>{' '}
          for the window trade-off,{' '}
          <Link href="/fourier/filtering" className={LINK}>
            Filtering
          </Link>{' '}
          for changing a sound’s spectrum, and <ModuleLink href="/information-theory">Information Theory</ModuleLink> for how much a sound can carry.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
