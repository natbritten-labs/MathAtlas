'use client';
import { DeepDive } from '@/components/shared/DeepDive';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { WavePropagationDemo } from '@/components/Electromagnetism/WavePropagationDemo';
import { PolarizationDemo } from '@/components/Electromagnetism/PolarizationDemo';
import { EMSpectrumDemo } from '@/components/Electromagnetism/EMSpectrumDemo';

export default function EMWavesPage() {
  return (
    <ElectromagnetismPageLayout slug="em-waves">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Electromagnetic Waves</h2>
        <p className="text-foreground/80 mb-4">Light, radio, and X-rays are all the same thing: electric and magnetic fields oscillating together and racing through empty space at the speed of light.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Wave Propagation</h2>
        <p className="text-foreground/80 mb-4">Slide the wavelength and watch the wave travel. E and B oscillate at right angles to each other and to the direction of travel, peaking together.</p>
        <WavePropagationDemo />
        <DeepDive title="Wave Propagation" accentColor="purple">
          <p><strong>Electromagnetic waves</strong> are self-propagating oscillations of electric and magnetic fields. E and B oscillate perpendicular to each other and to the direction of propagation, traveling at c = 3 &times; 10<sup>8</sup> m/s. Light, radio, X-rays, and gamma rays are all electromagnetic waves differing only in wavelength.</p>
          <p>Watch an electromagnetic wave propagate. E oscillates vertically, B horizontally, and the wave moves forward. They are in phase and perpendicular — a consequence of Maxwell&apos;s equations.</p>
          <p><strong>Key insight:</strong> EM waves require no medium — they propagate through vacuum. This resolved the 19th-century mystery of the luminiferous aether: there is no aether.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Polarization Explorer</h2>
        <p className="text-foreground/80 mb-4">Switch between linear, circular, and elliptical modes, and flip the handedness. Watch the path the tip of the E-field traces as the wave passes.</p>
        <PolarizationDemo />
        <DeepDive title="Polarization Explorer" accentColor="purple">
          <p><strong>Polarization</strong> describes the pattern traced by the E-field vector. Linear: a straight line. Circular: a circle. Elliptical: an ellipse. Polarization encodes information and is used in 3D movies, LCD screens, and quantum optics.</p>
          <p><strong>Key insight:</strong> Sunlight is unpolarized (random E directions). Polarizing sunglasses block one polarization, cutting glare. This is also how LCD screens work: they control which polarizations pass through.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">The Electromagnetic Spectrum</h2>
        <p className="text-foreground/80 mb-4">Click each band, from radio to gamma rays, to see its wavelength, frequency, and uses. Notice how thin the visible slice is.</p>
        <EMSpectrumDemo />
        <DeepDive title="The Electromagnetic Spectrum" accentColor="purple">
          <p>From radio waves (meters) to gamma rays (10&#x207B;&#xB9;&sup2; m), the EM spectrum spans over 20 orders of magnitude in wavelength. All travel at c; they differ only in frequency and energy. Click each band to explore its properties and applications.</p>
          <p><strong>Key insight:</strong> Visible light occupies a tiny sliver of the EM spectrum. Most of the electromagnetic universe is invisible to our eyes but detectable with instruments.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>EM waves: E and B perpendicular to each other and to propagation, traveling at c.</li>
          <li>Polarization describes the E-field pattern: linear, circular, or elliptical.</li>
          <li>The EM spectrum spans radio to gamma rays — all are the same phenomenon at different wavelengths.</li>
        </ul>
      </section>
    </ElectromagnetismPageLayout>
  );
}
