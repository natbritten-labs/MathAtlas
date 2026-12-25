import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { GravWaveVisualizer } from '@/components/Relativity/GravitationalWaves/GravWaveVisualizer';
import { PolarizationModes } from '@/components/Relativity/GravitationalWaves/PolarizationModes';
import { LIGODetectorSim } from '@/components/Relativity/GravitationalWaves/LIGODetectorSim';
import { InspiralChirpSignal } from '@/components/Relativity/GravitationalWaves/InspiralChirpSignal';

export const metadata: Metadata = {
  title: 'Gravitational Waves | Relativity | MathAtlas',
  description:
    'Shake masses and send out waves, stretch a ring of floating bodies, point the sky at LIGO, and dig two merging black holes out of the real data of 14 January 2025.',
};

export default function GravitationalWavesPage() {
  return (
    <RelativityPageLayout slug="gravitational-waves">
      <PageHeader title="Gravitational Waves" theme="amber">
        <p>
          If the Sun vanished, the Earth would go on circling the empty place for eight minutes. News in gravity travels at the speed of light, as a wave in the shape of space. Einstein predicted such waves in 1916, doubted them for years, and never expected anyone to
          detect one.
        </p>
      </PageHeader>

      <DemoSection title="Shake Something Heavy" try="Watch the orbiting pair, then take hold of the masses and shake them. The round star is a surprise." demo={<GravWaveVisualizer />} minHeight={950}>
        <TheoremProof
          kind="Theorem"
          name="A breathing ball sends no waves"
          accent="amber"
          statement={<>The gravitational field outside a round body does not change while the body stays round, however violently it swells or shrinks.</>}
        >
          <p>
            George Birkhoff proved in 1923 that the empty space outside any round distribution of matter has Schwarzschild’s metric, whose only free number is the mass M. The mass is conserved. So the metric outside is the same at every moment, and no wave can be passing.
          </p>
          <p>
            The next simplest motion does not work either. A body swinging to and fro as a whole must push something else the other way, since momentum is conserved. What is left is a change of shape: the <em>quadrupole</em>, the sum of mass times distance squared in each
            direction. Its second derivative in time is the wave.
          </p>
        </TheoremProof>
        <Prose>
          For two bodies of masses m<sub>1</sub> and m<sub>2</sub> a distance a apart, the wave at distance r has a strength of about 4G<sup>2</sup>m<sub>1</sub>m<sub>2</sub>/(c<sup>4</sup>ar). The two factors of G make it tiny. The Earth’s orbit round the Sun gives off 200 watts in gravitational waves, as much as a few light bulbs.
        </Prose>
      </DemoSection>

      <DemoSection title="What a Wave Does" try="Turn the L until it hears nothing. Then switch to the wave from above an orbit." demo={<PolarizationModes />} minHeight={950}>
        <Formula>
          ΔL / L = ½ (h<sub>+</sub> cos 2φ + h<sub>×</sub> sin 2φ)
        </Formula>
        <Prose>
          The masses in the ring feel no force. Each of them floats freely the whole time, and the distances between them change. A wave carries two independent patterns, plus and cross, turned by 45° against each other. The strongest waves ever received changed lengths by about one part in
          10<sup>21</sup>, which is the width of a hair compared with the distance to the nearest star.
        </Prose>
      </DemoSection>

      <DemoSection title="Listening With Light" try="Drag the source around the sky and find the blind spots. Then turn up the light until the wave stands out of the noise." demo={<LIGODetectorSim />} minHeight={1150}>
        <Prose>
          The two LIGO detectors, in Washington State and Louisiana, compare arms four kilometres long. Laser light is split, sent down both arms and brought together so that it cancels. If one arm grows, a little light appears at the output. Mirrors send the light back and
          forth some 300 times, and other mirrors recycle it, so that the few dozen watts of the laser build up to hundreds of kilowatts.
        </Prose>
        <DeepDive title="If space stretches, does the light not stretch too?" accentColor="amber">
          <p>
            It does. But the detector does not use light as a ruler. It uses it as a clock. When an arm becomes longer, a crest of light needs longer to come back, and it arrives out of step with the crest from the other arm. Fresh light enters all the time, much faster than the wave
            changes, so what stretching does to light already inside hardly matters.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Two Black Holes in Real Data" try="The red line is a real recording. Change the masses until your chirp fits and only noise is left over." demo={<InspiralChirpSignal />} minHeight={1150}>
        <Formula>
          f′ = (96/5) π<sup>8/3</sup> (GM/c³)<sup>5/3</sup> f<sup>11/3</sup>, with M = (m<sub>1</sub>m<sub>2</sub>)<sup>3/5</sup>/(m<sub>1</sub> + m<sub>2</sub>)<sup>1/5</sup>
        </Formula>
        <Prose>
          As two black holes lose energy to waves they circle faster, so the pitch rises, ever more quickly. The rate gives this particular combination of the masses, the <em>chirp mass</em>, almost at a glance. This is how the first detection, on 14 September 2015, was
          read: 36 and 29 Suns, of which three were turned into waves in a fifth of a second.
        </Prose>
        <Prose>
          The signal here, GW250114, is the clearest in the catalogue released in May 2026, which lists 390 candidates. It is loud enough to hear the merged hole ring like a struck bell. The tones agree with those of a black hole described by mass and spin alone, and the
          surface of the final hole is larger than the two original ones together, as Stephen Hawking said in 1971 it must be (LIGO, Virgo and KAGRA collaborations, Physical Review Letters 135, 111403, 2025).
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Gravitational waves come from masses changing their shape or arrangement. Round pulsations send none.</li>
          <li>They stretch one direction across their path while squeezing the other, by at most one part in 10<sup>21</sup> or so on Earth.</li>
          <li>From the rising pitch of a merger you can read the masses of two black holes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/black-holes">Black Holes</ModuleLink> for what collides, <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for interference, and{' '}
          <Link href="/relativity/speed-of-light" className={LINK}>
            The Speed of Light
          </Link>{' '}
          for Michelson’s own interferometer.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
