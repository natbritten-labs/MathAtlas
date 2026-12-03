'use client';

import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { SpectralMixingDesk } from '@/components/Fourier/Filtering/SpectralMixingDesk';
import { ConvolutionTheoremDemo } from '@/components/Fourier/Filtering/ConvolutionTheoremDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function FilteringPage() {
  return (
    <FourierPageLayout slug="filtering">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Shaping Signals in Frequency Space
        </h2>
        <p className="text-foreground/80">
          Bass boost, noise reduction, and photo sharpening all work the same way: turn
          some frequencies up, turn others down. Here you do it by hand, and hear the result.
        </p>
      </section>

      {/* Spectral Mixing Desk */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Spectral Mixing Desk</h2>
        <p className="text-foreground/80 mb-6">
          The grey hills are the spectrum of the sound; the yellow line is a gain for every
          frequency. Drag across the spectrum to draw your own curve, or start from a preset.
          Press play and flip between the original and the filtered sound while it loops. Try
          the notch on the noisy sine, then a band-pass on the voice to hear a telephone.
        </p>
        <SpectralMixingDesk />

        <DeepDive title="Filtering Is Multiplication" accentColor="purple">
          <p>
            A <strong>filter</strong> selectively removes or enhances frequencies. In the
            frequency domain that is the simplest operation there is: multiply each
            frequency&apos;s amplitude by a number between 0 and 1. The yellow curve is that
            list of numbers, called the filter&apos;s <strong>frequency response</strong>.
          </p>
          <p>
            The desk does it literally. The two-second clip is turned into a spectrum with
            one FFT, each bin is multiplied by the curve&apos;s gain at its frequency, and one
            inverse FFT turns the result back into sound. The violet spectrum is the grey one
            with your curve applied, and the violet trace underneath is what comes out.
          </p>
          <p>
            Each bin has a mirror image at the matching negative frequency, and the two
            must get the same gain. Give them different gains and the output would no longer
            be a real-valued sound.
          </p>
        </DeepDive>

        <DeepDive title="The Four Classic Filters" accentColor="purple">
          <p>
            <strong>Low-pass</strong> keeps low frequencies and blocks high ones: bass
            through a wall, or a blurred photo. On the voice it removes the bright upper
            formants and leaves a muffled vowel.
          </p>
          <p>
            <strong>High-pass</strong> keeps high frequencies: it removes rumble, and in
            images it keeps edges. The voice turns thin and hissy.
          </p>
          <p>
            <strong>Band-pass</strong> keeps one range. Radio tuning is a band-pass; so is
            the telephone, which keeps roughly 300 to 3,400 Hz.
          </p>
          <p>
            <strong>Notch</strong> removes one narrow range and keeps everything else. It is
            the standard cure for 50 or 60 Hz mains hum. Centre it on 440 Hz with the noisy
            sine and the tone disappears while the hiss stays.
          </p>
          <p>
            Real filters are described by their <strong>passband</strong> (what gets
            through), <strong>stopband</strong> (what is blocked), <strong>cutoff</strong>{' '}
            (where the change happens) and <strong>roll-off</strong> (how steeply). The
            presets here have soft edges; a hand-drawn cliff gives a brick-wall filter, and
            you may hear faint ringing from it, the same Gibbs effect that shows up at a
            square wave&apos;s corners.
          </p>
        </DeepDive>

        <DeepDive title="Filters in the Wild" accentColor="purple">
          <p>
            <strong>Audio equalisers</strong> are this desk with a few fixed sliders.{' '}
            <strong>Noise reduction</strong> measures the spectrum of the noise alone, then
            turns down the bins where noise dominates. <strong>Image sharpening</strong>{' '}
            boosts high spatial frequencies to make edges crisper.
          </p>
          <p>
            One thing the desk does that live equipment cannot: it filters the whole clip at
            once, so the output at each moment depends on the future as well as the past.
            Real-time filters must be causal, and they pay for it with delay or phase
            distortion.
          </p>
        </DeepDive>
      </section>

      {/* Convolution theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">The Convolution Theorem</h2>
        <p className="text-foreground/80 mb-6">
          In the time-domain panel the kernel is flipped and slid along the signal; at each
          position the overlapping values are multiplied and added into one output dot. In the
          frequency-domain panel the two spectra are simply multiplied bin by bin. Transform that product back and you
          get the violet line, which passes through every dot.
        </p>
        <ConvolutionTheoremDemo />

        <DeepDive title="Why Sliding Equals Multiplying" accentColor="purple">
          <p>
            Sliding, multiplying and adding is called <strong>convolution</strong>, written
            x * h. The convolution theorem says
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-sm text-center">
            FFT(x * h) = FFT(x) × FFT(h)
          </div>
          <p className="text-sm">
            Convolution in the time domain (*) is pointwise multiplication (×) in the
            frequency domain.
          </p>
          <p>
            The reason: a pure frequency e<sup>2πikn/N</sup> slid through any kernel comes out as the
            same frequency, scaled by the number H[k]. Write the signal as a sum of pure
            frequencies, and convolution scales each one by its own H[k], which is
            multiplication of spectra. The &quot;largest difference&quot; readout is pure
            rounding error, around 10⁻¹⁶.
          </p>
          <p>
            The demo uses circular convolution: a kernel that slides off the right end comes
            back on the left, because the FFT treats every signal as one period of a repeating
            one. Practical code pads with zeros first so the wrap-around falls on empty space.
          </p>
        </DeepDive>

        <DeepDive title="The Speed-Up" accentColor="purple">
          <p>
            Sliding a kernel across every point costs O(n²) multiplications. The theorem
            gives a shortcut:
          </p>
          <ol className="list-decimal list-inside space-y-2">
            <li>FFT the signal</li>
            <li>FFT the filter kernel</li>
            <li>Multiply them together</li>
            <li>Inverse FFT the result</li>
          </ol>
          <p>
            That is O(n log n). For the desk&apos;s 32,768-sample clip it is the difference
            between about a billion multiplications and about a million. Every long reverb,
            large blur and fast polynomial multiplication relies on it.
          </p>
        </DeepDive>
      </section>
    </FourierPageLayout>
  );
}
