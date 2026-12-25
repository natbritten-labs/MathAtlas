import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { FluxCalculatorDemo } from '@/components/Electromagnetism/Gauss/FluxCalculatorDemo';
import { SymmetricFieldDemo } from '@/components/Electromagnetism/Gauss/SymmetricFieldDemo';
import { ConductorShieldingDemo } from '@/components/Electromagnetism/Gauss/ConductorShieldingDemo';

export const metadata: Metadata = {
  title: 'Gauss’s Law | Electromagnetism | MathAtlas',
  description:
    'Pull a closed surface into any shape and watch the flux through it count the charge inside, design a cloud of charge and get its field, and test the inverse square law inside an empty shell.',
};

export default function GaussLawPage() {
  return (
    <ElectromagnetismPageLayout slug="gauss-law">
      <PageHeader title="Gauss’s Law" theme="purple">
        <p>
          Put a closed bag round some charges and add up the electric field coming out through it. The answer depends on how much charge is in the bag. It does not depend on the shape of the bag, or on where in it the charge sits.
        </p>
      </PageHeader>

      <DemoSection title="A Bag of Any Shape" try="Pull the purple points to bend the surface, then drag a charge out through it." demo={<FluxCalculatorDemo />} minHeight={940}>
        <Prose>
          Flux measures how much field passes through a surface: the part of E that points straight through, times the area. Out counts as plus and in as minus. Gauss’s law says what it adds up to over any closed surface.
        </Prose>
        <Formula>
          ∮ E · dA = Q<sub>inside</sub>/ε<sub>0</sub>, &nbsp; ε<sub>0</sub> ≈ 8.854 × 10<sup>−12</sup> F/m
        </Formula>
        <DeepDive title="Why the shape drops out" accentColor="purple">
          <TheoremProof kind="Theorem" name="Gauss’s law for a point charge" accent="purple" statement={<>The flux of the field of a point charge q through a closed surface is q/ε<sub>0</sub> if q is inside, and 0 if it is outside.</>}>
            <p>
              Take a small patch of the surface at distance r from the charge, and a narrow cone from the charge through its edge. If the patch is tilted by an angle α to the cone, its area is r<sup>2</sup> dΩ/cos α, where dΩ is the solid angle of the cone. Only the
              part E cos α of the field goes straight through.
            </p>
            <p>
              The flux is then (q/4πε<sub>0</sub>r<sup>2</sup>) · cos α · r<sup>2</sup> dΩ/cos α = q dΩ/4πε<sub>0</sub>. The distance and the tilt have both cancelled. This works because the force falls as exactly 1/r<sup>2</sup>, just as fast as the area of the cone grows.
            </p>
            <p>
              From a charge inside, every direction leaves the surface once more than it enters, so the cones add up to the full 4π and the flux is q/ε<sub>0</sub>. From a charge outside, every direction enters as often as it leaves, and the sum is 0. For
              many charges, add.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Symmetry Does the Work" try="Draw a cloud of charge with the grips, then slide the dashed surface through it." demo={<SymmetricFieldDemo />} minHeight={960}>
        <Prose>
          The law gives a total, not the field at each point. When the charge is symmetrical, the field must have the same strength all over a well-chosen surface, and then the total gives everything. For a ball of charge, E × 4πr<sup>2</sup> is the charge inside radius
          r, over ε<sub>0</sub>. Isaac Newton spent years on the same result for gravity: a planet pulls on things outside it as if its mass were all at its centre.
        </Prose>
      </DemoSection>

      <DemoSection title="The Empty Shell" try="Drag the test charge about inside the shell, then slide n towards 2." demo={<ConductorShieldingDemo />} minHeight={960}>
        <Prose>
          There is no field inside an evenly charged shell. Only an inverse square force does this, and that makes the shell a wonderfully sharp test. Instead of measuring forces at various distances, charge a hollow metal ball and look for any effect at all inside.
          Cavendish did it in the early 1770s with two globes and a pair of pith balls and got the power right to one part in fifty. He put the notes in a drawer. James Clerk Maxwell published them in 1879.
        </Prose>
        <Prose>
          The best limits since then say that if the power is not exactly 2, it differs by less than one part in a million billion. It would differ if the photon had a mass, so this is also a way of weighing light.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The electric flux out of any closed surface is the charge inside it divided by ε<sub>0</sub>.</li>
          <li>Charge outside the surface contributes as much flux in as out.</li>
          <li>With enough symmetry the law gives the field directly: 1/r<sup>2</sup> outside a ball, 1/r outside a long rod, constant beside a wide sheet.</li>
          <li>A charged shell has no field inside, and this is true only for an inverse square force.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/conductors-and-capacitors" className={LINK}>
            Conductors and Capacitors
          </Link>{' '}
          for shells of real metal, and <ModuleLink href="/vector-calculus/stokes-and-divergence">Stokes and Divergence</ModuleLink> for the theorem that turns this law into a statement about every point.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
