'use client';

import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { FFTVisualizerDemo } from '@/components/Fourier/Transform/FFTVisualizerDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function FourierTransformPage() {
  return (
    <FourierPageLayout slug="fourier-transform">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From Time to Frequency
        </h2>
        <p className="text-foreground/80">
          Feed in any signal and the <strong>Fourier Transform</strong> tells you which
          frequencies are inside it, and how strong each one is.
        </p>
      </section>

      {/* FFT Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          FFT Visualizer
        </h2>
        <p className="text-foreground/80 mb-6">
          Pick a waveform and compare the two panels. A sine wave makes a single spike,
          a square wave adds spikes at odd harmonics (1, 3, 5, 7...), and Custom lets you
          mix in a second frequency.
        </p>
        <FFTVisualizerDemo />
        <DeepDive title="From Time to Frequency" accentColor="purple">
          <p>
            The <strong>Fourier Transform</strong> is the generalization of Fourier
            series to non-periodic signals. It converts a signal from the time domain
            into the frequency domain, revealing which frequencies are present and
            how strong they are.
          </p>
          <p>
            The <strong>FFT (Fast Fourier Transform)</strong> is an efficient
            algorithm for computing this transformation in O(n log n) time, making it
            practical for real-time audio and signal processing.
          </p>
        </DeepDive>
        <DeepDive title="What to Notice" accentColor="purple">
          <p>
            Watch how different waveforms appear in the frequency domain. Notice:
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>A pure sine wave has a single frequency spike</li>
            <li>Square waves have odd harmonics (1, 3, 5, 7...)</li>
            <li>Complex waveforms spread energy across many frequencies</li>
          </ul>
        </DeepDive>
        <DeepDive title="The Mathematics" accentColor="purple">
          <p>
            <strong>Continuous Fourier Transform:</strong>
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-3 font-mono text-sm">
            F(ω) = ∫ f(t) e<sup>-iωt</sup> dt
          </div>
          <p>
            <strong>Discrete Fourier Transform (DFT):</strong>
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-3 font-mono text-sm">
            X[k] = Σ x[n] e<sup>-2πikn/N</sup>
          </div>
          <p>
            The DFT converts N samples to N frequency bins. The FFT computes this
            efficiently using divide-and-conquer (Cooley-Tukey algorithm).
          </p>
        </DeepDive>
        <DeepDive title="Key Properties" accentColor="purple">
          <p>
            <strong>Linearity</strong>: The transform of a sum equals the sum of
            transforms. Each frequency component can be analyzed independently.
          </p>
          <p>
            <strong>Time Shift = Phase Shift</strong>: Shifting a signal in time changes
            its phase but not its magnitude spectrum.
          </p>
          <p>
            <strong>Convolution Theorem</strong>: Convolution in time domain =
            multiplication in frequency domain. This makes filtering very efficient!
          </p>
          <p>
            <strong>Parseval&apos;s Theorem</strong>: Energy is preserved: total energy in
            time domain equals total energy in frequency domain.
          </p>
        </DeepDive>
        <DeepDive title="Nyquist and Aliasing" accentColor="purple">
          <p>
            When sampling a continuous signal, the <strong>Nyquist theorem</strong>
            states that you must sample at least twice the highest frequency present
            to avoid <strong>aliasing</strong> - where high frequencies masquerade as
            lower ones.
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-sm">
            f<sub>sample</sub> ≥ 2 × f<sub>max</sub>
          </div>
          <p className="text-sm">
            This is why CD audio samples at 44.1 kHz - to capture frequencies up to
            ~22 kHz, covering the range of human hearing.
          </p>
        </DeepDive>
      </section>
    </FourierPageLayout>
  );
}
