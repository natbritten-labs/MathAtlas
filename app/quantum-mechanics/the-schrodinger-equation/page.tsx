import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { LaunchDemo } from '@/components/QuantumMechanics/Equation/LaunchDemo';
import { BeatsDemo } from '@/components/QuantumMechanics/Equation/BeatsDemo';
import { PaintLabDemo } from '@/components/QuantumMechanics/Equation/PaintLabDemo';

export const metadata: Metadata = {
  title: 'The Schrödinger Equation | Quantum Mechanics | MathAtlas',
  description:
    'Paint walls, hills and wells and send an electron’s wave through them live, launch a packet and watch it travel and spread, and see energy as the rate at which phase turns.',
};

export default function TheSchrodingerEquationPage() {
  return (
    <QuantumMechanicsPageLayout slug="the-schrodinger-equation">
      <PageHeader title="The Schrödinger Equation" theme="emerald">
        <p>
          Left alone, a wave function changes smoothly and predictably. The rule was found by Erwin Schrödinger in the winter of 1925 to 1926, and it does for an electron what Newton’s second law does for a planet: given
          the state now, it gives the state at any later time.
        </p>
      </PageHeader>

      <DemoSection title="Paint a World for a Wave" try="Launch the wave, then turn on Paint and put something in its way." demo={<PaintLabDemo />} minHeight={900}>
        <Prose>The equation being solved in every cell of the picture is this one:</Prose>
        <Formula>
          iħ ∂ψ/∂t = −(ħ²/2m) ∇²ψ + V ψ
        </Formula>
        <Prose>
          The first term on the side of the sum reads how sharply ψ curves, which is the energy of motion. The second multiplies ψ by the potential energy V at that place: the walls, hills and wells you paint. The i
          turns the result by a quarter circle before adding it, so that ψ revolves where a sound wave would swing. Slits, focusing, reflection and tunnelling are not extra rules. They are what this one line does.
        </Prose>
        <DeepDive title="Why the chances keep adding up to 1" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="Conservation of probability"
            accent="emerald"
            statement={<>If ψ obeys the Schrödinger equation with a real potential and vanishes far away, then ∫|ψ|² does not change.</>}
          >
            <p>
              From the equation, ∂|ψ|²/∂t = ψ* ∂ψ/∂t + ψ ∂ψ*/∂t = (iħ/2m)(ψ*∇²ψ − ψ∇²ψ*), because the two terms with V cancel. The bracket is the divergence of ψ*∇ψ − ψ∇ψ*, so its integral over a large region is a flow through
              the boundary, where ψ vanishes. The flow J = (ħ/m) Im(ψ*∇ψ) is the current of probability: chance moves from place to place and is never made or lost.
            </p>
          </TheoremProof>
          <p>The solver has its own version of this law, exact up to rounding, which is what the readout of the chance still in the box checks. Only the absorbing edges reduce it.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Travelling and Spreading" try="Set the energy and the width, and compare the solver with the dashed prediction." demo={<LaunchDemo />}>
        <Prose>
          An electron with a fairly definite place is a packet: many waves of slightly different length added so that they cancel everywhere but near one spot. Short waves run faster than long ones, so the packet comes
          apart as it goes. Starting from a spread σ, a free Gaussian packet has at time t the spread
        </Prose>
        <Formula>
          σ(t) = σ √(1 + (ħt/2mσ²)²)
        </Formula>
        <Prose>
          The mass is in the bottom of the fraction. For an electron squeezed to a nanometre the width doubles in about 30 femtoseconds. A milligram grain of sand placed to within the width of an
          atom would take about ten years to spread to the width of two.
        </Prose>
      </DemoSection>

      <DemoSection title="Energy Is How Fast the Phase Turns" try="Mix two levels of a box and watch the shape move as their phases drift apart." demo={<BeatsDemo />} minHeight={740}>
        <Prose>
          For some states nothing moves at all but the phase, which turns at the steady rate E/h. These are the states of definite energy, and the equation for them has no time in it:
        </Prose>
        <Formula>−(ħ²/2m) ∇²ψ + V ψ = E ψ</Formula>
        <Prose>
          Everything that happens in quantum mechanics comes from adding such states. Two of them drift in and out of step (E₂ − E₁)/h times a second. That is the frequency at which the shape beats, and it is the frequency of the light an atom
          gives out in going from one to the other.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The Schrödinger equation gives the future of a wave function exactly. Chance enters only when something is measured.</li>
          <li>It keeps the total chance at 1: probability flows, and is never made or lost.</li>
          <li>A packet’s middle moves at ħk/m, and the packet spreads, faster if it was squeezed or if the particle is light.</li>
          <li>A state of energy E turns its phase E/h times a second. Movement is levels drifting out of step.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/quantum-mechanics/tunnelling" className={LINK}>
            Tunnelling
          </Link>{' '}
          for what happens at a hill,{' '}
          <Link href="/quantum-mechanics/trapped-particles" className={LINK}>
            Trapped Particles
          </Link>{' '}
          for states of definite energy, and <ModuleLink href="/quantum-field-theory/the-path-integral">The Path Integral</ModuleLink> for the same law as a sum over paths.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
