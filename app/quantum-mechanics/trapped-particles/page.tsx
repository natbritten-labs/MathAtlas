import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { DrawWellDemo } from '@/components/QuantumMechanics/Wells/DrawWellDemo';
import { ShootingDemo } from '@/components/QuantumMechanics/Wells/ShootingDemo';
import { DotsDemo } from '@/components/QuantumMechanics/Wells/DotsDemo';

export const metadata: Metadata = {
  title: 'Trapped Particles | Quantum Mechanics | MathAtlas',
  description:
    'Draw a potential well of any shape and see its energy levels at once, hunt for an allowed energy by launching the wave from one wall, and set the colour of a quantum dot by its size.',
};

export default function TrappedParticlesPage() {
  return (
    <QuantumMechanicsPageLayout slug="trapped-particles">
      <PageHeader title="Trapped Particles" theme="emerald">
        <p>
          Shut an electron in and its energy can no longer be anything you like. Only certain values are possible, with nothing between them. No extra rule is needed: it is what happens to any wave that has to fit.
        </p>
      </PageHeader>

      <DemoSection title="Draw a Well" try="Drag the grips to shape the potential. The levels follow as you move." demo={<DrawWellDemo />} minHeight={780}>
        <Prose>
          The simplest case is a box with hard walls, where ψ must be zero at both ends. The waves that fit are those with a whole number of half wavelengths across the width L, like the notes of a string, and their energies are
        </Prose>
        <Formula>
          E<sub>n</sub> = n² h² / 8mL², n = 1, 2, 3, …
        </Formula>
        <Prose>Any other shape has levels too, found by computer in the same way whatever it is. The spacing changes with the shape: wider apart towards the top of a box, even in a bowl, in close pairs when there are two hollows.</Prose>
        <TheoremProof kind="Theorem" name="Counting nodes" accent="emerald" statement={<>In one dimension the n-th level’s wave crosses zero exactly n − 1 times between the walls.</>}>
          <p>
            Write the angle θ(x) with ψ = r sin θ and ψ′ = r cos θ. Then θ starts at 0 at the first wall, and θ′ = cos²θ + (2m/ħ²)(E − V) sin²θ. At a zero of ψ the angle is a multiple of π and is increasing, so it never turns back through one:
            the number of zeros crossed is the number of multiples of π passed. The derivative grows with E, so the angle at the far wall grows steadily with E. A level occurs each time that final angle reaches a multiple of π, the first at
            π, the second at 2π, and the n-th at nπ, after passing n − 1 multiples on the way.
          </p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Hunt for an Allowed Energy" try="Slide the energy until the far end of the wave lands on zero." demo={<ShootingDemo />} minHeight={740}>
        <Prose>
          Pick an energy and start a wave at one wall. The equation then decides the rest. Inside the well the wave bends back towards zero, and in the region where the electron lacks the energy to be, it bends away. For almost every
          energy it ends by running off to infinity, and such a wave cannot describe anything. The levels are the exceptions.
        </Prose>
        <DeepDive title="Why there is always at least one level, and why it is not at the bottom" accentColor="emerald">
          <p>
            At the bottom of the well the electron would have no energy of motion, so ψ could not curve, and a wave that starts at zero and never curves can only stay at zero. Some curvature is needed, and its energy is the
            zero-point energy. It is never less than the uncertainty principle demands.
          </p>
          <p>
            In one dimension any well in otherwise level ground, however shallow, holds at least one level: a wide, gentle wave always gains more from the attraction than it pays in curvature. In three dimensions that is no longer true, and a well that is too shallow holds nothing. Two
            helium-3 atoms attract each other and still form no molecule.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Colour from Size" try="Shrink the dot and watch the light it absorbs move towards the blue." demo={<DotsDemo />} minHeight={780}>
        <Prose>
          A crystal a few nanometres across is a box for its electrons. In 1981 Alexei Ekimov, with Alexei Onushchenko, saw the effect in tiny crystals grown in glass, Louis Brus found it in crystals floating in liquid soon after, and in
          1993 Moungi Bawendi’s group learned to make them all one size. The three shared the 2023 Nobel Prize in Chemistry. Dots like these are in some television screens, turning blue light into pure green and red.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A confined wave must fit, so a trapped particle has separate energy levels.</li>
          <li>The n-th level has n − 1 nodes, and the lowest lies above the bottom of the well.</li>
          <li>In a box the energies go as n²/L²: halve the size and every level goes up four times.</li>
          <li>A quantum dot’s colour is set by its size.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/quantum-mechanics/the-harmonic-oscillator" className={LINK}>
            The Harmonic Oscillator
          </Link>{' '}
          for the bowl,{' '}
          <Link href="/quantum-mechanics/from-atoms-to-solids" className={LINK}>
            From Atoms to Solids
          </Link>{' '}
          for many wells in a row, and <ModuleLink href="/waves-and-optics/superposition-and-standing-waves">Standing Waves</ModuleLink> for strings and pipes.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
