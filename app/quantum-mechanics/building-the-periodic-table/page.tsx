import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { ShellsDemo } from '@/components/QuantumMechanics/Periodic/ShellsDemo';
import { IonisationDemo } from '@/components/QuantumMechanics/Periodic/IonisationDemo';
import { ExceptionsDemo } from '@/components/QuantumMechanics/Periodic/ExceptionsDemo';

export const metadata: Metadata = {
  title: 'Building the Periodic Table | Quantum Mechanics | MathAtlas',
  description:
    'Solve atoms from hydrogen to krypton in your browser, compare the energy to remove an electron with the measured values, and see why chromium and copper break the rule.',
};

export default function PeriodicTablePage() {
  return (
    <QuantumMechanicsPageLayout slug="building-the-periodic-table">
      <PageHeader title="Building the Periodic Table" theme="emerald">
        <p>
          Dmitri Mendeleev arranged the elements in 1869 by weight and behaviour, without knowing why the pattern repeats. The reason is a short list of quantum rules: the shapes of the hydrogen states, two electrons to each, and the push of electrons on one another.
        </p>
      </PageHeader>

      <DemoSection title="Shell by Shell" try="Add protons and electrons one at a time from hydrogen to krypton." demo={<ShellsDemo />} minHeight={860}>
        <Prose>
          With each n there are n² states in space, and each holds two electrons of opposite spin, so a shell has room for
        </Prose>
        <Formula>2 (1 + 3 + 5 + … + (2n − 1)) = 2n²</Formula>
        <Prose>
          electrons: 2, 8, 18, 32. The rows of the table are 2, 8, 8 and 18 long, which is not the same list. The difference comes from the other electrons. An s electron spends some time close to the nucleus, inside the inner shells, and feels more of its charge there than a p or a d electron does. So within a shell s lies lowest, then p, then d, and 3d lies so high that 4s begins to fill first.
        </Prose>
        <DeepDive title="How the computation works" accentColor="emerald">
          <p>
            The exact wave of argon’s 18 electrons depends on 54 coordinates, and no computer can store it. Douglas Hartree proposed in 1928 to let each electron move in the average field of all the others. The field depends on the waves and the waves on the field, so guess one, compute the other, and repeat until they agree.
          </p>
          <p>
            That average misses two things: electrons of the same spin avoid one another (<Link className={LINK} href="/quantum-mechanics/identical-particles">Identical Particles</Link>), and all electrons dodge each other from moment to moment. Walter Kohn and Lu Jeu Sham showed in 1965 how to include both through a correction that depends on the density. The version here takes that correction from a uniform gas of electrons, which is a rough guess for an atom and works better than it has any right to. More refined versions of the same idea are used across chemistry and materials science, and Kohn shared the Nobel Prize in Chemistry for it in 1998.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Energy to Take One Away" try="Let the computer work through the elements, then step along the curve." demo={<IonisationDemo />} minHeight={800}>
        <Prose>
          How tightly an atom holds its outermost electron decides much of its chemistry. Sodium parts with one easily and chlorine nearly completes a shell by gaining one, and together they make salt. The curve rises and falls in step with the rows of the table.
        </Prose>
      </DemoSection>

      <DemoSection title="Chromium and Copper" try="Step through the metals and see where moving one electron pays." demo={<ExceptionsDemo />} minHeight={800}>
        <Prose>
          The rule for filling, 1s 2s 2p 3s 3p 4s 3d 4p, is a summary and has exceptions. Two occur before krypton. Chromium should have two 4s and four 3d electrons, and has one and five. Copper should have two and nine, and has one and ten. No simple slogan covers every exception farther down the table. What decides is the total energy, and the contests are close.
        </Prose>
        <DeepDive title="Which goes first when an atom is ionised?" accentColor="emerald">
          <p>
            Potassium and calcium fill 4s before 3d. Yet when iron loses two electrons they come from 4s. There is no contradiction. The levels are not fixed shelves: they move as protons and electrons are added. By iron, 3d has sunk well inside 4s, and in the ion, with fewer electrons to screen the nucleus, it sinks farther still.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Exclusion makes electrons fill states from the bottom, two to each. A full shell is small and hard to disturb.</li>
          <li>Inner electrons hide the nucleus from outer ones. States with small l get past that screen, so s fills before p and p before d.</li>
          <li>An average-field calculation with nothing fitted to these atoms gives the energy to remove an electron to within about half an electronvolt on average.</li>
          <li>Chromium and copper move one electron from 4s to 3d because the total energy is lower that way.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/the-hydrogen-atom">The Hydrogen Atom</Link>, <Link className={LINK} href="/quantum-mechanics/molecules-and-bonds">Molecules and Bonds</Link>, and <ModuleLink href="/particle-physics">Particle Physics</ModuleLink> for another table built from quantum numbers.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
