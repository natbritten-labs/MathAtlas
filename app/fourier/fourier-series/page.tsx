'use client';

import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { SquareWaveBuilderDemo } from '@/components/Fourier/FourierSeries/SquareWaveBuilderDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function FourierSeriesPage() {
  return (
    <FourierPageLayout slug="fourier-series">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Any Periodic Function = Sum of Sines
        </h2>
        <p className="text-foreground/80">
          Even a wave with sharp corners, like a square wave, is secretly a sum of smooth
          sine waves. Add them one at a time and watch the corners appear.
        </p>
      </section>

      {/* Square Wave Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Building a Square Wave
        </h2>
        <p className="text-foreground/80 mb-6">
          Raise the Number of Terms slider and watch the flat tops and steep edges sharpen.
          Turn on Show Harmonics to see the individual sine waves, and look for the small
          overshoot that never goes away at each jump.
        </p>
        <SquareWaveBuilderDemo />
        <DeepDive title="Any Periodic Function = Sum of Sines" accentColor="purple">
          <p>
            One of the most remarkable discoveries in mathematics: <em>any</em> periodic
            function can be written as a sum of sine and cosine functions. This is the
            <strong> Fourier Series</strong>, named after Joseph Fourier who developed
            it while studying heat conduction.
          </p>
          <p>
            This means that complicated waves like square waves, sawtooth waves, or even
            the waveform of a musical instrument can all be broken down into simple
            sinusoidal components.
          </p>
        </DeepDive>
        <DeepDive title="The Gibbs Phenomenon" accentColor="purple">
          <p>
            Notice the &quot;ringing&quot; or overshoot near the discontinuities? This is
            called the <strong>Gibbs phenomenon</strong>. No matter how many terms
            you add, there will always be about a 9% overshoot at jump discontinuities.
          </p>
          <p>
            This is a fundamental property of Fourier series when approximating
            discontinuous functions - smooth sine waves struggle to perfectly capture
            instantaneous jumps.
          </p>
        </DeepDive>
        <DeepDive title="The Mathematical Form" accentColor="purple">
          <p>
            The Fourier series of a periodic function f(x) with period 2L is:
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-sm overflow-x-auto">
            f(x) = a₀/2 + Σ[aₙcos(nπx/L) + bₙsin(nπx/L)]
          </div>
          <p>
            Where the coefficients are:
          </p>
          <div className="space-y-2 text-sm font-mono bg-gray-100 dark:bg-gray-900 rounded p-4">
            <div>aₙ = (1/L) ∫f(x)cos(nπx/L)dx</div>
            <div>bₙ = (1/L) ∫f(x)sin(nπx/L)dx</div>
          </div>
        </DeepDive>
        <DeepDive title="Why This Works: Orthogonality" accentColor="purple">
          <p>
            The key mathematical insight is that sine and cosine functions at different
            frequencies are <strong>orthogonal</strong> - when you multiply two different
            harmonics and integrate over a period, you get zero:
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-sm">
            ∫sin(mx)sin(nx)dx = 0 when m ≠ n
          </div>
          <p>
            This orthogonality allows us to extract each coefficient independently by
            multiplying by the corresponding sine or cosine and integrating.
          </p>
        </DeepDive>
        <DeepDive title="Real-World Applications" accentColor="purple">
          <p>
            <strong>Audio &amp; Music</strong>: Musical timbre is determined by the harmonic
            content - a trumpet and flute playing the same note have different Fourier
            coefficients.
          </p>
          <p>
            <strong>Signal Processing</strong>: Filtering, compression, and analysis of
            signals all rely on the Fourier representation.
          </p>
          <p>
            <strong>Heat &amp; Vibration</strong>: Fourier developed the series to solve the
            heat equation - each term decays at its own rate.
          </p>
          <p>
            <strong>Quantum Mechanics</strong>: Wave functions are decomposed into energy
            eigenstates using similar techniques.
          </p>
        </DeepDive>
      </section>
    </FourierPageLayout>
  );
}
