import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { EquipotentialMapDemo } from '@/components/Electromagnetism/Potential/EquipotentialMapDemo';
import { GradientRelationDemo } from '@/components/Electromagnetism/Potential/GradientRelationDemo';
import { ParallelPlateDemo } from '@/components/Electromagnetism/Potential/ParallelPlateDemo';

export const metadata: Metadata = {
  title: 'Electric Potential | Electromagnetism | MathAtlas',
  description:
    'Let a charged marble go on a landscape of volts, draw any path across a field and watch the total come out the same, and steer a beam of electrons over a glowing screen.',
};

export default function ElectricPotentialPage() {
  return (
    <ElectromagnetismPageLayout slug="electric-potential">
      <PageHeader title="Electric Potential" theme="purple">
        <p>
          The field takes three numbers at every point. For charges that stay put, one is enough. Give each point a height, called the potential and measured in volts, and the field is the downhill slope.
        </p>
      </PageHeader>

      <DemoSection title="Hills and Hollows" try="Pick up the orange marble and let it go somewhere. Drag the charges to reshape the land." demo={<EquipotentialMapDemo />} minHeight={920}>
        <Prose>
          The potential V at a point is the energy needed to bring one coulomb there from far away. One volt is one joule per coulomb. A point charge q raises a hill, or digs a pit if it is negative, and the heights of several charges simply add.
        </Prose>
        <Formula>
          V = (1/4πε<sub>0</sub>) Σ q<sub>i</sub>/r<sub>i</sub>, &nbsp; E = −∇V, &nbsp; energy = qV
        </Formula>
        <Prose>
          Watch the mountain pass. A marble left exactly at the top of the pass would stay, but the slightest nudge sends it down one side. No arrangement of fixed charges has a hollow in empty space where a positive marble would settle for good. Samuel Earnshaw
          proved that in 1842, and you can try to beat him with the three hills, remembering that the marble there is held to the table.
        </Prose>
      </DemoSection>

      <DemoSection title="Any Way You Like" try="Draw a wandering path from A to B on the map, and compare it with the one before." demo={<GradientRelationDemo />} minHeight={920}>
        <Prose>
          A height only makes sense if it does not depend on how you climbed to it. Going from A to B, the field does work on you with every step, and the total has to be the same along every path. For the field of charges at rest it always is.
        </Prose>
        <DeepDive title="Why every path agrees" accentColor="purple">
          <TheoremProof
            kind="Theorem"
            name="The field of fixed charges is a slope"
            accent="purple"
            statement={<>For any charges at rest, ∫E · dl from A to B depends only on A and B.</>}
          >
            <p>
              Take one charge q first. Its field points along the line from the charge, so in a small step dl only the change in distance, dr, counts: E · dl = q dr/4πε<sub>0</sub>r<sup>2</sup>. A step sideways, round the charge, adds nothing.
            </p>
            <p>
              The sum along the path is then the integral of q/4πε<sub>0</sub>r<sup>2</sup> from r<sub>A</sub> to r<sub>B</sub>, which is (q/4πε<sub>0</sub>)(1/r<sub>A</sub> − 1/r<sub>B</sub>). The path itself has dropped out. The field of many charges is the sum of such
              fields, and so its integral is a sum of terms that each depend only on the two ends.
            </p>
          </TheoremProof>
          <p>
            Fields made by a changing magnet do not have this property. Round a loop they can add up to something, and <Link href="/electromagnetism/ampere-faraday" className={LINK}>every generator depends on it</Link>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Writing with Electrons" try="Steer the beam yourself, or let two voltages draw the figure. Then change the speed of the electrons." demo={<ParallelPlateDemo />} minHeight={900}>
        <Prose>
          Between two flat plates the potential climbs steadily and the field is the same everywhere: V/d, the volts divided by the gap. An electron that falls through 2,000 volts reaches about a twelfth of the speed of light. Send it between such plates and it curves like a thrown ball,
          then flies straight to the screen.
        </Prose>
        <Prose>
          In 1897 J. J. Thomson bent such rays with electric plates and with magnets, and worked out the ratio of their charge to their mass. It was more than a thousand times that of a hydrogen ion. He had found the electron.
        </Prose>
        <Formula>shift at the screen = V L D / (2 d V<sub>gun</sub>)</Formula>
        <Prose>Here L is the length of the plates, d their gap and D the distance from their middle to the screen. The mass and charge of the electron cancel.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Potential is energy per coulomb, and its unit is the volt. Potentials of several charges add as plain numbers.</li>
          <li>The electric field is the downhill slope of the potential, and crosses every equipotential at a right angle.</li>
          <li>For charges at rest, the volts between two points do not depend on the path.</li>
          <li>Between parallel plates the field is V/d, which steers a beam in proportion to the voltage.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/vector-calculus/gradients-and-optimization">Gradients and Optimization</ModuleLink> for slopes of functions in general, and{' '}
          <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for energy as a landscape.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
