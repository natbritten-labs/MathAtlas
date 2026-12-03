'use client';

import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { SineWaveAnatomyDemo } from '@/components/Fourier/Waves/SineWaveAnatomyDemo';
import { CircleToWaveDemo } from '@/components/Fourier/Waves/CircleToWaveDemo';
import { WaveSuperpositionDemo } from '@/components/Fourier/Waves/WaveSuperpositionDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function WavesPage() {
  return (
    <FourierPageLayout slug="waves">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Building Blocks of Fourier Analysis
        </h2>
        <p className="text-foreground/80">
          Every periodic signal, from a violin note to a heartbeat, can be built out of
          one simple shape: the <strong>sine wave</strong>. Here is where it comes from
          and how it combines.
        </p>
      </section>

      {/* Circle to Wave Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Circular Motion = Sine Wave
        </h2>
        <p className="text-foreground/80 mb-6">
          Watch the point go around the circle and follow its height across to the
          graph: steady circular motion traces out a sine wave. Change the speed to see
          the wave squeeze together.
        </p>
        <CircleToWaveDemo />
        <DeepDive title="Circles and Waves" accentColor="purple">
          <p>
            Before diving into Fourier analysis, we need to understand its fundamental
            building block: the <strong>sine wave</strong>. Remarkably, any periodic
            function can be built from sine waves of different frequencies and
            amplitudes.
          </p>
          <p>
            The deep connection between circles and waves is key to understanding
            Fourier analysis. Watch how uniform circular motion naturally generates
            a sine wave when we track the vertical position over time.
          </p>
        </DeepDive>
      </section>

      {/* Sine Wave Anatomy */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Anatomy of a Sine Wave
        </h2>
        <p className="text-foreground/80 mb-6">
          Move the frequency, amplitude, and phase sliders one at a time. Frequency
          packs in more cycles, amplitude makes the wave taller, and phase slides it
          sideways.
        </p>
        <SineWaveAnatomyDemo />
        <DeepDive title="Frequency, Amplitude, and Phase" accentColor="purple">
          <p>
            Every sine wave is fully described by three parameters.
          </p>
          <p>
            <strong>Frequency (f)</strong>: How many complete cycles occur per unit time.
            Higher frequency = faster oscillation.
          </p>
          <p>
            <strong>Amplitude (A)</strong>: The maximum height of the wave from the center
            line. Controls the &quot;loudness&quot; or intensity.
          </p>
          <p>
            <strong>Phase (φ)</strong>: The horizontal shift of the wave. Determines where
            the wave &quot;starts&quot; in its cycle.
          </p>
        </DeepDive>
        <DeepDive title="The Mathematical Form" accentColor="purple">
          <div className="bg-card rounded p-4 font-mono text-sm mb-4">
            y(t) = A sin(2πft + φ)
          </div>
          <p>
            Where:
          </p>
          <ul className="list-disc list-inside space-y-1 text-sm">
            <li><code>A</code> = amplitude</li>
            <li><code>f</code> = frequency (cycles per second, or Hz)</li>
            <li><code>t</code> = time</li>
            <li><code>φ</code> = phase (initial angle in radians)</li>
          </ul>
        </DeepDive>
      </section>

      {/* Wave Superposition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Wave Superposition
        </h2>
        <p className="text-foreground/80 mb-6">
          Switch waves on and off and tune each one&apos;s frequency, amplitude, and
          phase. The combined wave is just their sum, point by point.
        </p>
        <WaveSuperpositionDemo />
        <DeepDive title="The Superposition Principle" accentColor="purple">
          <p>
            The <strong>superposition principle</strong> states that waves can be
            added together point by point. This is the heart of Fourier analysis:
            complex signals are simply sums of simple sine waves.
          </p>
        </DeepDive>
      </section>
    </FourierPageLayout>
  );
}
