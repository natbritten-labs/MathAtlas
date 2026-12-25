import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { WavePropagationDemo } from '@/components/Electromagnetism/Waves/WavePropagationDemo';
import { PolarizationDemo } from '@/components/Electromagnetism/Waves/PolarizationDemo';
import { EMSpectrumDemo } from '@/components/Electromagnetism/Waves/EMSpectrumDemo';

export const metadata: Metadata = {
  title: 'Electromagnetic Waves | Electromagnetism | MathAtlas',
  description:
    'Paint mirrors, glass and wire mesh into a tank where Maxwell’s equations run in real time, add a polariser and get more light, and slide through the whole spectrum at its true size.',
};

export default function EMWavesPage() {
  return (
    <ElectromagnetismPageLayout slug="em-waves">
      <PageHeader title="Electromagnetic Waves" theme="purple">
        <p>
          A changing magnetic field makes an electric one, and a changing electric field makes a magnetic one. Once started, the two can travel on together with no charge anywhere near. Radio, warmth from a fire, the colours of a sunset and the X-rays at a hospital are all this one thing.
        </p>
      </PageHeader>

      <DemoSection title="A Tank of Light" try="Choose a scene, then paint metal or glass in the way of the wave and see what it does." demo={<WavePropagationDemo />} minHeight={1060}>
        <Prose>
          Nothing here has been told about reflection, refraction or shadows. The tank is a fine grid. At each tick every cell changes its magnetic field by the curl of the electric field round it, and then its electric field by the curl of the magnetic one. Metal is a place where the electric field is held at zero, and glass a place where it changes more slowly. The rest follows from two of Maxwell’s equations.
        </Prose>
        <Prose>
          Kane Yee published the method in 1966, with the two fields half a step apart in space and in time. Engineers design aerials and phones with it today.
        </Prose>
        <DeepDive title="A wave equation from two curls" accentColor="purple">
          <TheoremProof kind="Theorem" name="Fields in empty space travel at c" accent="purple" statement={<>Where there is no charge and no current, each component of E and of B obeys the wave equation, with speed 1/√(μ<sub>0</sub>ε<sub>0</sub>).</>}>
            <p>
              Take fields that vary only along x and in time, with E along y and B along z. Two of the equations are then
            </p>
            <Formula>
              ∂E/∂x = −∂B/∂t &nbsp;&nbsp;and&nbsp;&nbsp; −∂B/∂x = μ<sub>0</sub>ε<sub>0</sub> ∂E/∂t
            </Formula>
            <p>Differentiate the first by x and the second by t. The mixed derivative of B appears in both, and removing it leaves</p>
            <Formula>
              ∂²E/∂x² = μ<sub>0</sub>ε<sub>0</sub> ∂²E/∂t²
            </Formula>
            <p>
              Any shape f(x − ct) solves this when c² = 1/(μ<sub>0</sub>ε<sub>0</sub>), and so does f(x + ct). Put the first into ∂E/∂x = −∂B/∂t and it gives E = cB: the two fields rise and fall together, at right angles to each other and to the way the wave is going. The same steps in three dimensions use the identity curl curl E = grad div E − ∇²E, with div E = 0.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Direction of the Shaking" try="Start with the crossed pair, then add a third polariser between them." demo={<PolarizationDemo />} minHeight={1080}>
        <Prose>
          The electric field of a light wave points across the beam, and it can point across it in any direction. Sunlight is a jumble of all of them. A polariser passes only the part along its own axis, and what comes out is lined up with that axis:
        </Prose>
        <Formula>brightness out = brightness in × cos² θ</Formula>
        <Prose>
          Étienne-Louis Malus found this rule around 1809, after looking through a crystal at sunlight reflected from a window. Light that glances off water or a wet road is polarised too, mostly level with the ground, which is why sunglasses with upright polarisers cut the glare.
        </Prose>
      </DemoSection>

      <DemoSection title="From Radio to Gamma Rays" try="Drag the ring from one end of the spectrum to the other." demo={<EMSpectrumDemo />} minHeight={1000}>
        <Prose>
          Maxwell’s equations contain no preferred length. A wave as long as a mountain range and one smaller than an atom obey the same laws and cross empty space at the same speed. They differ in what they can push about: a radio wave moves the electrons in an aerial, visible light moves the outer electrons of molecules, and a gamma ray can break up a nucleus.
        </Prose>
        <Prose>
          One of the numbers does not come from Maxwell. Light is taken up in lumps whose energy is proportional to frequency, and that is quantum theory. It explains why weak ultraviolet light can damage skin while a much brighter red lamp cannot.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Electric and magnetic fields can carry each other through empty space, always at the speed of light.</li>
          <li>Reflection, shadows, lenses and waveguides all come out of the same two rules applied cell by cell.</li>
          <li>The field points across the beam. A polariser keeps the part along its axis and lines up what it lets through.</li>
          <li>Radio, light and X-rays differ only in wavelength, over a range of more than a billion billion.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/radiation-and-antennas" className={LINK}>
            Radiation and Antennas
          </Link>{' '}
          for how waves are launched, <ModuleLink href="/waves-and-optics/polarisation">Polarisation</ModuleLink> and <ModuleLink href="/waves-and-optics/diffraction">Diffraction</ModuleLink> for more on light, and <ModuleLink href="/quantum-mechanics/why-classical-physics-failed">Why Classical Physics Failed</ModuleLink> for the lumps.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
