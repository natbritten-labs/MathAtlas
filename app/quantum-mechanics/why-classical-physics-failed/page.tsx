import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { CollapseDemo } from '@/components/QuantumMechanics/Failed/CollapseDemo';
import { SpectraDemo } from '@/components/QuantumMechanics/Failed/SpectraDemo';
import { VibrationsDemo } from '@/components/QuantumMechanics/Failed/VibrationsDemo';

export const metadata: Metadata = {
  title: 'Why Classical Physics Failed | Quantum Mechanics | MathAtlas',
  description:
    'A classical atom computed as it collapses in 1.6 × 10⁻¹¹ seconds, the sharp spectral lines of real elements with Balmer’s rule to fit, and Planck’s quanta shared out among vibrations.',
};

export default function WhyClassicalPhysicsFailedPage() {
  return (
    <QuantumMechanicsPageLayout slug="why-classical-physics-failed">
      <PageHeader title="Why Classical Physics Failed" theme="emerald">
        <p>
          In 1911 Ernest Rutherford showed that an atom is a tiny heavy nucleus with electrons somewhere around it. By the best physics of the day, such a thing could not exist for a billionth of a second. It could
          not have a definite size or a definite colour either, and every atom of hydrogen has both.
        </p>
      </PageHeader>

      <DemoSection title="The Atom That Should Collapse" try="Press Play to follow a classical electron from its orbit to the proton. Then start it further out." demo={<CollapseDemo />}>
        <Prose>
          A charge that changes direction gives out light: that is how a radio aerial works. An electron on an orbit changes direction all the time, so it must shine, and the energy has to come from somewhere. It comes
          from the orbit, which shrinks. Nothing in classical physics stops the fall.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Lifetime of a classical atom"
          accent="emerald"
          statement={<>An electron on a circular orbit of radius a about a proton falls in after a time t = a³/(4 c r₀²), where r₀ = e²/4πε₀mc² is 2.8 millionths of a nanometre.</>}
        >
          <p>
            Larmor’s formula gives the power radiated as (2/3)(e²/4πε₀) A²/c³ for an acceleration A = e²/(4πε₀mr²). The energy on a circular orbit is E = −e²/(8πε₀r). Setting dE/dt equal to minus the power gives dr/dt
            = −4c r₀²/(3r²), so r³ falls at the constant rate 4c r₀² and reaches zero at t = a³/(4c r₀²). For a = 0.0529 nm that is 1.6 × 10⁻¹¹ s.
          </p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Colours That Will Not Smear" try="Change the element, then slide Balmer’s number until the dashed marks sit on hydrogen’s lines." demo={<SpectraDemo />}>
        <Prose>
          Light from a glowing gas, spread out by a prism, is a handful of thin bright lines. Each element has its own set, which is how helium was found in sunlight in 1868, decades before anyone isolated it on Earth.
          Sharp lines mean that an atom changes its energy only by certain definite amounts. In 1913 Niels Bohr built that into a model of hydrogen by decree: only certain orbits allowed, and light given out
          in the jumps between them. It gave Balmer’s number correctly, and it offered no reason for the rule.
        </Prose>
      </DemoSection>

      <DemoSection title="Heat That Will Not Spread" try="Let the vibrations trade quanta, and change the temperature." demo={<VibrationsDemo />}>
        <Prose>
          The first crack had come from something as homely as a glowing poker. Classical physics gives every vibration of light in an oven the same average energy, kT. There is no limit to how fast light can vibrate, so the oven
          would hold infinite energy, nearly all of it at the shortest wavelengths. In December 1900 Max Planck found that the measured glow follows if a vibration of frequency f can take up energy only in lumps of
        </Prose>
        <Formula>E = hf</Formula>
        <Prose>
          with h = 4.14 × 10⁻¹⁵ eV·s. Fast vibrations have lumps too large for heat to supply, and they stay still. The glow itself, and how its colour gives the temperature of a star, is in{' '}
          <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink>; light arriving in lumps of the same size is in <ModuleLink href="/waves-and-optics/waves-and-quanta">Waves and Quanta</ModuleLink>.
        </Prose>
        <DeepDive title="Why the average falls to zero" accentColor="emerald">
          <p>
            At temperature T a state of energy E turns up in proportion to e<sup>−E/kT</sup>. If the energy can take any value from zero up, the average is ∫E e<sup>−E/kT</sup> dE / ∫e<sup>−E/kT</sup> dE = kT, whatever the vibration’s
            frequency. If it can only be 0, hf, 2hf, …, the integrals become sums, and the average is hf/(e<sup>hf/kT</sup> − 1). When hf is much smaller than kT the sum is as good as the integral and the average is kT. When hf is much
            larger, the average is close to hf e<sup>−hf/kT</sup>, which is as good as nothing.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A classical hydrogen atom would radiate its energy away and collapse in 1.6 × 10⁻¹¹ seconds.</li>
          <li>Real atoms last, and give out light at a few sharp wavelengths that whole numbers describe: B·n²/(n² − 4) for the visible lines of hydrogen.</li>
          <li>A vibration of frequency f holds energy in lumps of hf. Fast ones stay frozen, and a hot oven holds a finite amount of light.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/quantum-mechanics/the-hydrogen-atom" className={LINK}>
            The Hydrogen Atom
          </Link>{' '}
          for the lines computed from an equation, <ModuleLink href="/electromagnetism">Electromagnetism</ModuleLink> for why accelerating charges radiate, and{' '}
          <ModuleLink href="/classical-mechanics/where-it-ends">Where It Ends</ModuleLink> for other limits of Newton’s physics.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
