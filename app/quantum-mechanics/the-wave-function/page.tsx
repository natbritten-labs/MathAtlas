import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { ShapeDemo } from '@/components/QuantumMechanics/WaveFunction/ShapeDemo';
import { TwoHumpsDemo } from '@/components/QuantumMechanics/WaveFunction/TwoHumpsDemo';
import { DiffractionDemo } from '@/components/QuantumMechanics/WaveFunction/DiffractionDemo';

export const metadata: Metadata = {
  title: 'The Wave Function | Quantum Mechanics | MathAtlas',
  description:
    'Shape a wave function and build its histogram one detection at a time, see how a hidden phase decides what happens later, and diffract electrons, neutrons and molecules from a nickel crystal.',
};

export default function TheWaveFunctionPage() {
  return (
    <QuantumMechanicsPageLayout slug="the-wave-function">
      <PageHeader title="The Wave Function" theme="emerald">
        <p>
          Quantum mechanics describes an electron by a wave, written ψ and called the wave function. It gives each place a number. The square of that number’s size is the chance of finding the electron there,
          and nothing in the theory says more than the chance.
        </p>
      </PageHeader>

      <DemoSection title="One Detection at a Time" try="Drag the grips to shape ψ, then press Play and watch where electrons in that state are found." demo={<ShapeDemo />} minHeight={760}>
        <Prose>
          Each electron is found whole, at one place. A second electron prepared in exactly the same way is found somewhere else. The pattern belongs to the state, and it shows only when many are counted. Max Born proposed
          this reading of ψ in 1926, in a paper on collisions, and it earned him a Nobel Prize in 1954.
        </Prose>
        <Theorem kind="Rule" name="Max Born, 1926" accent="emerald">
          The chance of finding the particle between x and x + dx is |ψ(x)|² dx. The chances over all places add up to 1.
        </Theorem>
      </DemoSection>

      <DemoSection title="The Part a Look Cannot See" try="Turn the phase of the second hump, then move time forward and back." demo={<TwoHumpsDemo />} minHeight={760}>
        <Prose>
          The numbers ψ gives are complex: each has a size and a phase, an angle on a circle, shown here as a colour. The size alone fixes what a look now would find. The phase decides what happens when parts of the wave
          meet. Two states with identical chances today can have quite different chances tomorrow, so the phase is as much a part of the state as the size is.
        </Prose>
        <DeepDive title="Which phase, exactly?" accentColor="emerald">
          <p>
            Turning the phase of the whole wave at once changes nothing that can be observed, now or later: |e<sup>iφ</sup>ψ|² = |ψ|², and the equation of motion carries the common factor along. Only differences of phase between
            one part of the wave and another count. For two humps ψ₁ and ψ₂ with a phase φ between them,
          </p>
          <Formula>|ψ₁ + e<sup>iφ</sup>ψ₂|² = |ψ₁|² + |ψ₂|² + 2|ψ₁||ψ₂| cos(φ + φ₂ − φ₁)</Formula>
          <p>The last term is the interference. It vanishes wherever one of the humps is absent, which is why it cannot be seen until they overlap.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Waves That Bounce Off Crystals" try="Set the energy to 54 electronvolts, then swap the electron for something heavier." demo={<DiffractionDemo />} minHeight={720}>
        <Prose>In his thesis of 1924 Louis de Broglie gave every particle a wavelength, Planck’s constant divided by its momentum:</Prose>
        <Formula>λ = h/p</Formula>
        <Prose>
          Three years later Clinton Davisson and Lester Germer saw electrons leave a nickel crystal in beams, as X-rays do, and George Paget Thomson saw rings from thin films. Interference has since been seen with
          atoms, with molecules of thousands of atoms and, in work published in January 2026 by a group in Vienna, with clusters of several thousand sodium atoms. The build-up of a two-slit pattern one particle at a time is in{' '}
          <ModuleLink href="/quantum/wave-particle">Wave-Particle Duality</ModuleLink> and <ModuleLink href="/waves-and-optics/waves-and-quanta">Waves and Quanta</ModuleLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A state is a wave function ψ, a complex number at every place. |ψ|² is the chance of finding the particle there.</li>
          <li>Each detection is one definite result; the pattern shows only over many identically prepared particles.</li>
          <li>Phase does not show in a single look at position, and it decides how parts of the wave add when they meet.</li>
          <li>Everything has a wavelength λ = h/p. For large objects it is too short to notice.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/quantum-mechanics/the-schrodinger-equation" className={LINK}>
            The Schrödinger Equation
          </Link>{' '}
          for how ψ changes in time,{' '}
          <Link href="/quantum-mechanics/measurement" className={LINK}>
            Measurement
          </Link>{' '}
          for what a look does to it, and <ModuleLink href="/waves-and-optics/interference">Interference</ModuleLink> for the same sums with light.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
