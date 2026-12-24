import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { BarrierDemo } from '@/components/QuantumMechanics/Tunnelling/BarrierDemo';
import { AlphaDemo } from '@/components/QuantumMechanics/Tunnelling/AlphaDemo';
import { MicroscopeDemo } from '@/components/QuantumMechanics/Tunnelling/MicroscopeDemo';

export const metadata: Metadata = {
  title: 'Tunnelling | Quantum Mechanics | MathAtlas',
  description:
    'Send an electron’s wave at a barrier of any shape, explain alpha-decay half-lives across twenty-odd powers of ten with one radius, and scan a row of atoms with a tunnelling microscope.',
};

export default function TunnellingPage() {
  return (
    <QuantumMechanicsPageLayout slug="tunnelling">
      <PageHeader title="Tunnelling" theme="emerald">
        <p>
          A ball without the energy to climb a hill never reaches the other side. A wave does not stop dead at the foot. It fades into the hill, and if the hill is thin enough, some of it comes out beyond.
        </p>
      </PageHeader>

      <DemoSection title="A Barrier of Any Shape" try="Drag the grips to shape the barrier, then slide the energy of the beam." demo={<BarrierDemo />} minHeight={860}>
        <Prose>
          Where the potential V is above the energy E, the Schrödinger equation makes ψ curve away from zero instead of towards it, so the wave decays. Its rate of decay is κ = √(2m(V − E))/ħ, about 5 per nanometre for an electron one
          electronvolt short. A useful estimate of the chance of getting through adds that up along the way:
        </Prose>
        <Formula>
          T ≈ exp(−2 ∫ κ(x) dx)
        </Formula>
        <DeepDive title="One flat wall, exactly" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="A square barrier"
            accent="emerald"
            statement={<>For a wall of height V and width w, and E &lt; V, the chance of transmission is T = 1 / (1 + V² sinh²(κw) / 4E(V − E)).</>}
          >
            <p>
              Outside the wall ψ is e<sup>ikx</sup> + r e<sup>−ikx</sup> before it and t e<sup>ikx</sup> after it; inside, a sum of e<sup>κx</sup> and e<sup>−κx</sup>. Matching ψ and ψ′ at both faces gives four linear equations for four unknowns.
              Eliminating the middle two leaves 1/t = e<sup>ikw</sup> [cosh κw + i (κ² − k²)/(2kκ) sinh κw]. Taking the squared size, and using cosh² = 1 + sinh², gives 1/T = 1 + ((k² + κ²)/2kκ)² sinh² κw, and (k² + κ²)²/4k²κ² = V²/4E(V − E).
            </p>
          </TheoremProof>
          <p>
            For a thick wall sinh κw is close to e<sup>κw</sup>/2 and T becomes 16 E(V − E)/V² · e<sup>−2κw</sup>. The exponential is the estimate above; the number in front of it is what the estimate leaves out.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Alpha Decay" try="Step through the nuclei, then change the radius that all of them share." demo={<AlphaDemo />} minHeight={860}>
        <Prose>
          In 1911 Hans Geiger and John Mitchell Nuttall noticed that nuclei which give off faster alpha particles die sooner, very much sooner: a little more energy, and a half-life shorter by many powers of ten. George Gamow
          explained it in 1928, as did Ronald Gurney and Edward Condon independently the same year. The alpha particle rattles about in the nucleus some 10²¹ times a second, each time with the same tiny chance of tunnelling out through the electric
          repulsion of the other protons. The energy sits in the exponent, so doubling it changes everything.
        </Prose>
        <Prose>Nothing tells a particular nucleus when to go. Each has the same chance in every second, however long it has waited, and that is exactly the law of a constant half-life.</Prose>
      </DemoSection>

      <DemoSection title="Feeling Atoms with a Current" try="Let the tip scan the row, then switch what is held fixed and what is read." demo={<MicroscopeDemo />} minHeight={820}>
        <Prose>
          Bring a sharp metal tip within a nanometre of a surface, apply a small voltage, and electrons tunnel across the gap. The current falls by about a factor of ten for every tenth of a nanometre, so it reports distance with absurd
          precision. Gerd Binnig and Heinrich Rohrer built the first such microscope at IBM in Zurich in 1981 and shared the 1986 Nobel Prize in Physics for it, with Ernst Ruska for the electron microscope.
        </Prose>
        <Prose>
          Tunnelling is not confined to single particles. The 2025 Nobel Prize in Physics went to John Clarke, Michel Devoret and John Martinis for experiments in 1984 and 1985 in which the current of a whole superconducting circuit, billions of paired electrons
          acting as one, tunnelled out of a trapped state.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A wave fades inside a barrier it lacks the energy to cross, and carries on beyond it if the barrier is thin.</li>
          <li>The chance is roughly exp(−2∫κ dx): exponential in the width and in the square root of the missing energy.</li>
          <li>That exponential turns a factor of two in energy into more than twenty powers of ten in the half-lives of nuclei.</li>
          <li>Two barriers with a gap can let through what each one alone would stop, at the energies that fit between them.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/quantum-mechanics/trapped-particles" className={LINK}>
            Trapped Particles
          </Link>{' '}
          for a well with two hollows, and <ModuleLink href="/quantum-field-theory/the-path-integral">The Path Integral</ModuleLink> for tunnelling as a sum over paths.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
