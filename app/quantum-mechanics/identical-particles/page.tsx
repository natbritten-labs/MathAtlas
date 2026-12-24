import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { PairDemo } from '@/components/QuantumMechanics/Identical/PairDemo';
import { MirrorDemo } from '@/components/QuantumMechanics/Identical/MirrorDemo';
import { FillDemo } from '@/components/QuantumMechanics/Identical/FillDemo';

export const metadata: Metadata = {
  title: 'Identical Particles | Quantum Mechanics | MathAtlas',
  description:
    'See one wave function for two electrons, send pairs of photons at a half-silvered mirror, and fill a box to feel why matter resists being squeezed.',
};

export default function IdenticalParticlesPage() {
  return (
    <QuantumMechanicsPageLayout slug="identical-particles">
      <PageHeader title="Identical Particles" theme="emerald">
        <p>
          No scratch or serial number tells one electron from another. For everyday things “exactly alike” is a figure of speech. For electrons it is exact, and it has consequences: chemistry, the hardness of a table, and stars that refuse to collapse.
        </p>
      </PageHeader>

      <DemoSection title="One Wave for Two" try="Slide through the collision, and change what a swap does to the wave." demo={<PairDemo />} minHeight={860}>
        <Prose>
          Two particles do not have two waves. They have one, ψ(x₁, x₂), with a value for each pair of places. If the particles are identical, then swapping x₁ and x₂ describes the same situation, so |ψ|² cannot change. That leaves two possibilities:
        </Prose>
        <Formula>ψ(x₂, x₁) = ± ψ(x₁, x₂)</Formula>
        <Prose>
          Particles with the plus sign are called bosons; photons are an example. Those with the minus sign are called fermions, among them electrons, protons and neutrons. Every particle found so far with whole-number spin is a boson and every one with half-number spin is a fermion. Markus Fierz and Wolfgang Pauli showed in 1939 and 1940 why relativity requires the match.
        </Prose>
        <DeepDive title="The exclusion principle" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="Pauli’s exclusion, 1925"
            accent="emerald"
            statement={<>Two identical fermions cannot be in the same state. More generally, N of them need N different states.</>}
          >
            <p>
              Put one in state a and one in state b. The wave that changes sign on swapping is ψ(1, 2) = [a(1)b(2) − b(1)a(2)]/√2. If a = b, it is zero everywhere, and a wave that is zero everywhere describes no particles at all.
            </p>
            <p>
              For N particles, the same construction is a determinant: rows for states, columns for particles. Swapping two columns changes its sign, as required, and if two rows are equal it vanishes. ∎
            </p>
          </TheoremProof>
          <p>
            Here a state includes the spin. That is why two electrons, one up and one down, can share an orbital. Determinants and their signs are in <ModuleLink href="/linear-algebra/determinants">Linear Algebra</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Leaving Together" try="Bring the delay to zero, then switch from photons to electrons." demo={<MirrorDemo />} minHeight={860}>
        <Prose>
          In 1987 Chung Ki Hong, Zhe-Yu Ou and Leonard Mandel in Rochester sent pairs of photons at a half-silvered mirror and counted how often one came out on each side. As the arrival times drew level, those counts fell almost to nothing. The width of the dip told them the length of the pulses to a fraction of a picosecond. The effect is used today to check that photons from separate sources are truly alike.
        </Prose>
        <Prose>
          The opposite tendency was shown for atoms in 2007. In one apparatus, falling clouds of helium-4 atoms, which are bosons, arrived at a detector bunched together, and helium-3 atoms, which are fermions, arrived spaced apart.
        </Prose>
      </DemoSection>

      <DemoSection title="Why Matter Takes Up Room" try="Add particles, squeeze the box, and compare the two kinds." demo={<FillDemo />} minHeight={820}>
        <Prose>
          Atoms are mostly the size of their outer electrons’ waves, and those are large because the inner states are already taken. Freeman Dyson and Andrew Lenard proved in 1967 that ordinary matter is stable only because its electrons obey exclusion. If they were bosons, the energy released in bringing two lumps together would grow faster than their size, and matter would shrink as it was piled up.
        </Prose>
        <Prose>
          The same push of electrons holds up a white dwarf, a burnt-out star the size of the Earth with the mass of the Sun. It has a limit, and what happens beyond it is told in <ModuleLink href="/black-holes/how-black-holes-form">How Black Holes Form</ModuleLink>. Cooling a gas of either kind is the subject of <ModuleLink href="/thermodynamics/quantum-gases">Quantum Gases</ModuleLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Several particles share one wave function, with a place for each of them in it.</li>
          <li>Swapping identical bosons leaves the wave unchanged. Swapping identical fermions flips its sign.</li>
          <li>So two fermions are never in the same state, and bosons are found together more often than chance.</li>
          <li>Exclusion makes fermions fill levels from the bottom up, which gives atoms their variety and matter its bulk.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/building-the-periodic-table">Building the Periodic Table</Link>, <Link className={LINK} href="/quantum-mechanics/from-atoms-to-solids">From Atoms to Solids</Link>.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
