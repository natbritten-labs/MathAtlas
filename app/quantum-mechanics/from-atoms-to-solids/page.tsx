import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { AddWellsDemo } from '@/components/QuantumMechanics/Solids/AddWellsDemo';
import { BandsDemo } from '@/components/QuantumMechanics/Solids/BandsDemo';
import { FillBandsDemo } from '@/components/QuantumMechanics/Solids/FillBandsDemo';

export const metadata: Metadata = {
  title: 'From Atoms to Solids | Quantum Mechanics | MathAtlas',
  description:
    'Add wells one at a time until their levels merge into bands, follow an electron through an endless row, and fill the bands to make a metal or an insulator.',
};

export default function SolidsPage() {
  return (
    <QuantumMechanicsPageLayout slug="from-atoms-to-solids">
      <PageHeader title="From Atoms to Solids" theme="emerald">
        <p>
          Copper carries a current more than a million million million times better than glass. Both are full of electrons. The difference is in which energies the electrons may have, and that comes from putting many atoms side by side.
        </p>
      </PageHeader>

      <DemoSection title="One Well After Another" try="Add wells, then change the thickness of the walls between them." demo={<AddWellsDemo />} minHeight={880}>
        <Prose>
          Two wells side by side turn each level into a pair, as two protons do for one electron in <Link className={LINK} href="/quantum-mechanics/molecules-and-bonds">Molecules and Bonds</Link>. Three wells give three, and so on. A grain of salt has more than a million million million atoms in a crystal, and its levels lie so close that only the strips they fill, the bands, can be made out. Between the bands are gaps with no states at all.
        </Prose>
      </DemoSection>

      <DemoSection title="A Row Without End" try="Raise the barriers, then slide the wave number to the edge of its range." demo={<BandsDemo />} minHeight={860}>
        <Prose>
          In 1928 Felix Bloch asked how electrons pass through a crystal so easily when there is an atom in the way every few tenths of a nanometre. He found that a perfectly regular row does not scatter them. The waves of definite energy have the form
        </Prose>
        <Formula>ψ(x) = e<sup>ikx</sup> u(x),&nbsp; with u(x + a) = u(x)</Formula>
        <DeepDive title="Bloch’s theorem in one dimension" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="Bloch, 1928"
            accent="emerald"
            statement={<>In a potential of period a, energy E is allowed exactly when |½ tr M(E)| ≤ 1, where M(E) is the matrix taking (ψ, ψ′) across one period. Then ½ tr M(E) = cos ka.</>}
          >
            <p>
              For a given E the equation has two independent solutions, so crossing one period is a linear map M of the pair (ψ, ψ′). The quantity ψ₁ψ₂′ − ψ₂ψ₁′ does not change along x, so det M = 1. The eigenvalues of M therefore multiply to 1 and add up to tr M.
            </p>
            <p>
              If |tr M| &gt; 2 they are real, λ and 1/λ with |λ| ≠ 1. Every solution then grows without limit in one direction or the other and none can be a state. If |tr M| ≤ 2 they are e<sup>ika</sup> and e<sup>−ika</sup> with 2 cos ka = tr M. An eigenvector gives a solution with ψ(x + a) = e<sup>ika</sup>ψ(x), and u(x) = e<sup>−ikx</sup>ψ(x) has period a. ∎
            </p>
          </TheoremProof>
          <p>
            In three dimensions k is a vector and the shape of its range follows from the crystal’s symmetry. The repeating pattern also has its own waves, whose diffraction is how crystals are mapped: see <ModuleLink href="/waves-and-optics/diffraction">Diffraction</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Metal or Insulator" try="Push the electrons of a metal, then those of diamond. Then warm some silicon." demo={<FillBandsDemo />} minHeight={880}>
        <Prose>
          Electrons fill the bands from the bottom, two to each state (<Link className={LINK} href="/quantum-mechanics/identical-particles">Identical Particles</Link>). Alan Wilson pointed out in 1931 what follows. If the topmost band in use is part full, there are free states next to the filled ones, and the smallest push makes a current. If it is exactly full, there is nowhere to go but across the gap.
        </Prose>
        <Prose>
          A semiconductor is an insulator whose gap is small. Its power lies in how easily it is changed: one atom of phosphorus among a million of silicon supplies electrons that need no lifting across the gap. That control makes the switches in <ModuleLink href="/how-computers-work/switches-and-transistors">Switches and Transistors</ModuleLink>. Run backwards, an electron falling across a gap gives out light of that energy, which is an LED.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>N wells side by side turn each level into N, which crowd into a band as N grows.</li>
          <li>In a perfectly regular crystal an electron’s wave runs on without being scattered.</li>
          <li>Gaps open where waves reflected from successive cells add up.</li>
          <li>A part-filled band conducts and a full one does not. Whether a solid is a metal, an insulator or a semiconductor depends on the filling and the size of the gap.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/trapped-particles">Trapped Particles</Link>, <ModuleLink href="/waves-and-optics/coupled-oscillators">Coupled Oscillators</ModuleLink>, where a row of springs has bands of its own.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
