'use client';

import dynamic from 'next/dynamic';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const GravWaveVisualizer = dynamic(() => import('@/components/Relativity/GravitationalWaves/GravWaveVisualizer').then(m => m.GravWaveVisualizer), { ssr: false });
import { PolarizationModes } from '@/components/Relativity/GravitationalWaves/PolarizationModes';
import { LIGODetectorSim } from '@/components/Relativity/GravitationalWaves/LIGODetectorSim';
import { InspiralChirpSignal } from '@/components/Relativity/GravitationalWaves/InspiralChirpSignal';

export default function GravitationalWavesPage() {
  return (
    <RelativityPageLayout slug="gravitational-waves">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Ripples in Spacetime
        </h2>
        <p className="text-foreground/80">
          Accelerating masses send ripples through spacetime itself. In 2015 LIGO caught one
          from two black holes merging 1.3 billion light-years away.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Binary Inspiral & Merger
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch two objects spiral in, merge, and ring down while ripples spread across the
          mesh: blue is compression, amber is stretching. Change the mass ratio and playback
          speed.
        </p>
        <GravWaveVisualizer />
        <DeepDive title="Ripples in Spacetime" accentColor="amber">
          <p>
            Einstein predicted in 1916 that accelerating masses create ripples in
            the fabric of spacetime — <strong>gravitational waves</strong>. These
            waves travel at the speed of light, stretching and squeezing space as
            they pass. In 2015, LIGO made the first direct detection: the merger
            of two black holes 1.3 billion light-years away, opening an entirely
            new window on the universe.
          </p>
        </DeepDive>
        <DeepDive title="Binary Inspiral & Merger" accentColor="amber">
          <p>
            Two compact objects — neutron stars or black holes — spiral toward each
            other, radiating energy as gravitational waves. As they lose energy, the
            orbit tightens: the frequency and amplitude increase in a distinctive
            <strong> chirp</strong>. The spiral accelerates until the objects merge
            in a cataclysmic event, followed by a ringdown as the merged remnant
            settles.
          </p>
          <p>
            <strong>Try it:</strong> Watch two objects spiral inward while ripples
            propagate through the spacetime mesh. The color encodes strain —
            blue for compression, amber for stretching. Adjust the mass ratio and
            playback speed to explore different scenarios.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Polarization: Plus & Cross
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the plus and cross modes and watch a ring of test particles stretch one
          way while squeezing the other. Adjust the amplitude and frequency.
        </p>
        <PolarizationModes />
        <DeepDive title="Polarization: Plus & Cross" accentColor="amber">
          <p>
            Gravitational waves have two polarization modes. The <strong>plus
            mode</strong> (h+) stretches space along one axis while compressing
            the other. The <strong>cross mode</strong> (h&times;) does the same
            but rotated 45°. Together, they describe any gravitational wave.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          LIGO: Detecting the Undetectable
        </h2>
        <p className="text-foreground/80 mb-4">
          Turn the gravitational wave on and watch one arm stretch while the other shrinks,
          shifting the interference pattern at the detector.
        </p>
        <LIGODetectorSim />
        <DeepDive title="LIGO: Detecting the Undetectable" accentColor="amber">
          <p>
            LIGO uses laser interferometry to detect length changes of 10⁻¹⁸ meters —
            one-thousandth the diameter of a proton. Two 4 km arms form an L shape.
            A gravitational wave stretches one arm while compressing the other,
            creating an interference pattern in the laser light.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Chirp Signal
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the two masses and press Play Chirp to hear the signal sped up to an audible tone.
          Notice how the masses change how fast the pitch sweeps upward before it cuts off at
          merger.
        </p>
        <InspiralChirpSignal />
        <DeepDive title="The Chirp Signal" accentColor="amber">
          <p>
            The gravitational waveform from a binary inspiral encodes the masses
            and distance of the system. The <strong>chirp mass</strong> determines
            how the frequency sweeps upward. Listen to the chirp — when sped up
            to audible frequencies, it sounds like a rising tone that ends abruptly
            at merger.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Gravitational waves</strong> — Ripples in spacetime produced
            by accelerating masses, traveling at c
          </li>
          <li>
            <strong>Binary inspiral</strong> — Two orbiting compact objects radiate
            energy, spiraling inward with increasing frequency
          </li>
          <li>
            <strong>Two polarizations</strong> — Plus and cross modes stretch and
            squeeze space in perpendicular patterns
          </li>
          <li>
            <strong>LIGO</strong> — Detects spacetime distortions of 10⁻¹⁸ m
            using laser interferometry
          </li>
        </ul>
      </section>
    </RelativityPageLayout>
  );
}
