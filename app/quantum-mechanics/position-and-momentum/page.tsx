import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { TwoViewsDemo } from '@/components/QuantumMechanics/Uncertainty/TwoViewsDemo';
import { GapDemo } from '@/components/QuantumMechanics/Uncertainty/GapDemo';
import { SmallestAtomDemo } from '@/components/QuantumMechanics/Uncertainty/SmallestAtomDemo';

export const metadata: Metadata = {
  title: 'Position and Momentum | Quantum Mechanics | MathAtlas',
  description:
    'See one quantum state in position and in momentum at once, send a wave through a narrowing gap, and find the size of an atom from the price of confinement. The uncertainty principle as a theorem about waves.',
};

export default function PositionAndMomentumPage() {
  return (
    <QuantumMechanicsPageLayout slug="position-and-momentum">
      <PageHeader title="Position and Momentum" theme="emerald">
        <p>
          A wave function answers questions about where a particle is. The same wave answers questions about its momentum, once you ask what wavelengths it is built from. The two answers are tied together: a wave
          cannot be narrow in both.
        </p>
      </PageHeader>

      <DemoSection title="One State, Two Views" try="Squeeze the width and watch the second picture. Then bend the phase, which changes only one of the two." demo={<TwoViewsDemo />} minHeight={780}>
        <Prose>
          A wave of a single length, going on for ever, has one definite momentum and no particular place. To make a bump you must add waves of different lengths, and a narrower bump needs a wider range of them. The spreads
          obey a law found by Werner Heisenberg in 1927 and proved in this form by Earle Kennard the same year.
        </Prose>
        <TheoremProof kind="Theorem" name="The uncertainty principle" accent="emerald" statement={<>For every state, Δx · Δp ≥ ħ/2.</>}>
          <p>
            Shift x and p so that both averages are zero, and write p̂ = −iħ d/dx. For any real number s the integral ∫|xψ + (is/ħ) p̂ψ|² dx = ∫|xψ + sψ′|² dx is not negative. Expanding, and using ∫x(ψ*ψ′ + ψψ*′) dx = ∫x (|ψ|²)′ dx =
            −1, it equals (Δx)² − s + s²(Δp)²/ħ². A quadratic in s that is never negative has discriminant 1 − 4(Δx)²(Δp)²/ħ² ≤ 0, which is the claim. Equality needs xψ + sψ′ = 0, whose solution is the bell curve
            ψ ∝ e<sup>−x²/2s</sup>.
          </p>
        </TheoremProof>
        <Prose>
          Notice what the proof does not mention: instruments, clumsiness or anyone looking. It is about what the state holds. Both spreads are what you would find by preparing the same state many times, measuring position in half the
          runs and momentum in the other half, each as precisely as you like. The mathematics is the same as for a short sound and its pitch, in <ModuleLink href="/fourier/uncertainty-principle">The Uncertainty Principle</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Through a Narrow Gap" try="Narrow the gap and see how the wave leaves it. Each finished run is added to the table." demo={<GapDemo />} minHeight={820}>
        <Prose>
          A gap in a wall selects particles by position. What comes through is a wave as wide as the gap, and a wave that narrow has to contain sideways momentum. The electron was not knocked sideways. It is in a different state from the one
          that arrived, with its own spread of momenta.
        </Prose>
      </DemoSection>

      <DemoSection title="Why Atoms Have a Size" try="Slide the radius to find the lowest total energy, then swap the electron for a muon." demo={<SmallestAtomDemo />} minHeight={700}>
        <Prose>
          Pull an electron’s cloud in around a proton and the attraction grows as 1/a. But a cloud squeezed to a size a must hold momenta of about ħ/a, and the energy of motion that goes with them grows as 1/a². Below a certain radius confinement
          wins. The balance is struck at
        </Prose>
        <Formula>a₀ = 4πε₀ħ²/me² = 0.0529 nm</Formula>
        <Prose>which is the Bohr radius. An atom keeps its size because there is no cheaper state for it to fall into.</Prose>
        <DeepDive title="Why a tonne of matter does not collapse either" accentColor="emerald">
          <p>
            One atom is stable by this argument. Bulk matter needs more: with N particles there are about N² pairs attracting and repelling, and it is not obvious that the energy per particle stays bounded. Freeman Dyson and Andrew Lenard
            proved in 1967 that it does, provided the electrons (or the nuclei) obey the exclusion principle. Elliott Lieb and Walter Thirring gave a much shorter proof in 1975. Dyson also showed that without exclusion the energy
            would grow faster than the number of particles, and ordinary matter would shrink, releasing an enormous amount of energy.
          </p>
          <p>
            So the solidity of a table rests on two things: confinement costs energy, and electrons refuse to share a state. The second is the subject of{' '}
            <Link href="/quantum-mechanics/identical-particles" className={LINK}>
              Identical Particles
            </Link>
            .
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Position and momentum are two views of one wave, joined by the Fourier transform.</li>
          <li>Δx · Δp ≥ ħ/2 for every state. It is a theorem about waves, and it holds however gently or precisely you measure.</li>
          <li>Confining a particle to a size a costs it an energy of about ħ²/2ma². That price fixes the size of atoms.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/quantum-mechanics/the-hydrogen-atom" className={LINK}>
            The Hydrogen Atom
          </Link>{' '}
          for the full solution, <ModuleLink href="/waves-and-optics/diffraction">Diffraction</ModuleLink> for light through gaps, and <ModuleLink href="/classical-mechanics/phase-space">Phase Space</ModuleLink> for position and momentum together in Newton’s physics.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
