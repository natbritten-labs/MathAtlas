import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { FourEquationsDemo } from '@/components/Electromagnetism/Maxwell/FourEquationsDemo';
import { DisplacementCurrentDemo } from '@/components/Electromagnetism/Maxwell/DisplacementCurrentDemo';
import { MaxwellSymmetryDemo } from '@/components/Electromagnetism/Maxwell/MaxwellSymmetryDemo';

export const metadata: Metadata = {
  title: 'Maxwell’s Equations | Electromagnetism | MathAtlas',
  description:
    'Carry a charge about and watch all four of Maxwell’s equations balance, find the current that is missing inside a capacitor, and get the speed of light from two weighings on a bench.',
};

export default function MaxwellEquationsPage() {
  return (
    <ElectromagnetismPageLayout slug="maxwell-equations">
      <PageHeader title="Maxwell’s Equations" theme="purple">
        <p>
          Four short equations hold everything known about electricity and magnetism outside the quantum world. James Clerk Maxwell completed them in the 1860s by adding a single term, and that term turned a theory of magnets and batteries into a theory of light.
        </p>
      </PageHeader>

      <DemoSection title="All Four at Once" try="Carry the charge through the box, stop it suddenly, and look for any moment when a pair of bars disagrees." demo={<FourEquationsDemo />} minHeight={1080}>
        <Formula>
          div E = ρ/ε<sub>0</sub> &nbsp;·&nbsp; div B = 0 &nbsp;·&nbsp; curl E = −∂B/∂t &nbsp;·&nbsp; curl B = μ<sub>0</sub>J + μ<sub>0</sub>ε<sub>0</sub> ∂E/∂t
        </Formula>
        <Prose>
          The first says that electric field lines start and end on charge, and how many. The second says that magnetic lines never start or end. The third and fourth say what makes a field go round in circles: a changing magnetic field does it to E, and a current or a changing electric field does it to B.
        </Prose>
        <Prose>
          Maxwell himself wrote them as twenty equations. The compact form in which they are printed today, on blackboards and T-shirts, is due mostly to Oliver Heaviside in the 1880s.
        </Prose>
      </DemoSection>

      <DemoSection title="The Missing Current" try="Pull the film into the gap between the plates, where no charge ever goes." demo={<DisplacementCurrentDemo />} minHeight={960}>
        <Prose>
          Ampère’s law counts the current through a surface bounded by a loop. But which surface? A flat one is pierced by the wire. One that bulges into the gap of a capacitor is pierced by nothing. The magnetic field round the rim cannot depend on a surface that we only imagine, so something is missing from the law.
        </Prose>
        <Prose>
          In the gap the electric field is growing. Maxwell let ε<sub>0</sub> times the rate of change of its flux count as a current, and the two surfaces agree.
        </Prose>
        <DeepDive title="Why the new term is exactly right" accentColor="purple">
          <TheoremProof kind="Theorem" name="The extra term and conservation of charge" accent="purple" statement={<>If charge is conserved and Gauss’s law holds, then J + ε<sub>0</sub> ∂E/∂t has no divergence, so its flux is the same through every surface with the same rim.</>}>
            <p>
              Conservation says that the charge in a small volume falls only by flowing out of it: div J = −∂ρ/∂t. Take the rate of change of Gauss’s law, ε<sub>0</sub> div E = ρ, to get ε<sub>0</sub> div ∂E/∂t = ∂ρ/∂t. Add the two:
            </p>
            <Formula>
              div (J + ε<sub>0</sub> ∂E/∂t) = −∂ρ/∂t + ∂ρ/∂t = 0
            </Formula>
            <p>
              Two surfaces with one rim enclose a volume between them. By the divergence theorem, whatever flows in through the first flows out through the second. Without the extra term, curl B = μ<sub>0</sub>J would force div J to vanish everywhere, since the divergence of a curl is zero, and no capacitor could ever be charged.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Number That Should Not Have Been There" try="Take more weighings on each side and watch where your answer settles." demo={<MaxwellSymmetryDemo />} minHeight={1020}>
        <Prose>
          With his new term in place, Maxwell found that the fields could keep each other going, with no charge near, as a wave. Its speed came out as a combination of the two constants that measure the strength of electric and magnetic forces:
        </Prose>
        <Formula>
          c = 1/√(μ<sub>0</sub>ε<sub>0</sub>)
        </Formula>
        <Prose>
          Wilhelm Weber and Rudolf Kohlrausch had already measured the number in 1856 with charges and coils. In October 1861 Maxwell wrote to Faraday that it came to 193,088 miles a second, against 193,118 for light by Fizeau’s experiment. He concluded that light consists of waves in the same medium that causes electric and magnetic
          phenomena.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Four laws, each a budget that balances on every box and every loop at every instant.</li>
          <li>A changing electric field makes a magnetic one, just as a changing magnetic field makes an electric one.</li>
          <li>Without Maxwell’s term the laws would contradict the conservation of charge.</li>
          <li>The strengths of electric and magnetic forces together fix a speed, and it is the speed of light.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/em-waves" className={LINK}>
            Electromagnetic Waves
          </Link>{' '}
          for what the equations predict, <ModuleLink href="/vector-calculus/stokes-and-divergence">Stokes and the Divergence Theorem</ModuleLink> for div and curl, and <ModuleLink href="/yang-mills/electromagnetism-as-a-gauge-theory">Electromagnetism as a Gauge Theory</ModuleLink> for a deeper reason behind them.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
