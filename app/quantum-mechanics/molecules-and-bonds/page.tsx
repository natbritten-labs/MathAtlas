import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { ShareDemo } from '@/components/QuantumMechanics/Molecules/ShareDemo';
import { CurveDemo } from '@/components/QuantumMechanics/Molecules/CurveDemo';
import { ShakeDemo } from '@/components/QuantumMechanics/Molecules/ShakeDemo';

export const metadata: Metadata = {
  title: 'Molecules and Bonds | Quantum Mechanics | MathAtlas',
  description:
    'Bring two protons together around one electron, see the wave that binds and the wave that does not, and compute the length, strength and vibrations of the bond.',
};

export default function MoleculesPage() {
  return (
    <QuantumMechanicsPageLayout slug="molecules-and-bonds">
      <PageHeader title="Molecules and Bonds" theme="emerald">
        <p>
          Why should two atoms stick? The simplest case has one electron and two protons, the molecule H₂⁺. The electron’s wave spreads over both, and that sharing holds the protons together.
        </p>
      </PageHeader>

      <DemoSection title="Sharing One Electron" try="Move the protons and compare the two ways the wave can join up." demo={<ShareDemo />} minHeight={860}>
        <Prose>
          The electron near one proton has the wave of a hydrogen atom. Near two protons it can have either, or a sum of both, and since the protons are the same, the sums that belong to definite energies are
        </Prose>
        <Formula>ψ<sub>±</sub> ≈ ψ(first proton) ± ψ(second proton)</Formula>
        <Prose>
          The plus sign lowers the energy and is called bonding. The minus sign raises it and is called antibonding. The same splitting happens to an electron in two neighbouring wells: see <Link className={LINK} href="/quantum-mechanics/trapped-particles">Trapped Particles</Link>.
        </Prose>
      </DemoSection>

      <DemoSection title="How Long and How Strong" try="Slide the protons, or let them settle, and compare the exact curve with the simple guess." demo={<CurveDemo />} minHeight={800}>
        <Prose>
          The bond is a balance. As the protons approach, the electron’s energy falls and their own repulsion rises. The total has a minimum, and its place and depth are the length and strength of the bond.
        </Prose>
        <DeepDive title="A guess is always too high" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="The variational principle"
            accent="emerald"
            statement={<>For any wave φ, the average energy ⟨φ|H|φ⟩/⟨φ|φ⟩ is at least the lowest energy E₀.</>}
          >
            <p>
              Write φ = Σ c<sub>n</sub>ψ<sub>n</sub> in terms of the true states, with energies E₀ ≤ E₁ ≤ E₂ ≤ …. Then the average energy is Σ|c<sub>n</sub>|²E<sub>n</sub> / Σ|c<sub>n</sub>|², an average of numbers none of which is less than E₀. ∎
            </p>
          </TheoremProof>
          <p>
            So the dashed bonding curve lies above the exact one at every distance, and any change to a guess that lowers its energy is an improvement. Most of quantum chemistry is a search for better guesses. Letting the two hydrogen waves shrink a little as the protons approach recovers most of the missing depth.
          </p>
        </DeepDive>
        <DeepDive title="What about two electrons?" accentColor="emerald">
          <p>
            Two electrons with opposite spins can both use the bonding wave, which makes H₂, with a bond of 4.75 eV to H₂⁺’s 2.79 eV. It is less than twice as strong because the electrons repel each other. With a third and a fourth electron the antibonding wave has to be used, and it raises the energy slightly more than the bonding wave lowers it. That is why helium atoms, with two electrons each, do not form a molecule in this way.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Vibrations Without Adjustable Numbers" try="Climb the levels until the molecule breaks." demo={<ShakeDemo />} minHeight={820}>
        <Prose>
          The curve found for the electron becomes the potential in which the nuclei move. Solving Schrödinger’s equation a second time, now for the nuclei, gives the vibrations, and the first of them has been measured to about ten significant figures. H₂⁺ is common in space, where it starts a chain of reactions that forms many other molecules.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>An electron near two nuclei has two ways to spread over both: in step, with lower energy, or opposed, with higher.</li>
          <li>The length of a bond is where the total energy is least.</li>
          <li>Any guessed wave gives an energy that is too high, so lower is better.</li>
          <li>The energy of the electrons acts as the spring on which the nuclei vibrate.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/the-harmonic-oscillator">The Harmonic Oscillator</Link>, <Link className={LINK} href="/quantum-mechanics/from-atoms-to-solids">From Atoms to Solids</Link>, and <ModuleLink href="/linear-algebra/eigenvectors">Eigenvectors</ModuleLink>.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
