import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { MagnetAndCoilDemo } from '@/components/Electromagnetism/Frames/MagnetAndCoilDemo';
import { RideTheWireDemo } from '@/components/Electromagnetism/Frames/RideTheWireDemo';
import { FieldMixerDemo } from '@/components/Electromagnetism/Frames/FieldMixerDemo';

export const metadata: Metadata = {
  title: 'Fields and Relativity | Electromagnetism | MathAtlas',
  description:
    'Move a magnet past a coil or the coil past the magnet, ride beside a charge and see magnetism turn into electricity, and find the observer for whom one of the fields is gone.',
};

export default function FieldsAndRelativityPage() {
  return (
    <ElectromagnetismPageLayout slug="fields-and-relativity">
      <PageHeader title="Fields and Relativity" theme="purple">
        <p>
          A charge at rest makes only an electric field. A moving charge makes a magnetic one too. But moving past whom? Two people who drive past each other must disagree about which charges are moving, and so about which fields are there. Yet they must agree about what happens.
        </p>
      </PageHeader>

      <DemoSection title="Move the Magnet or Move the Coil" try="Compare the first two buttons, then set both moving together." demo={<MagnetAndCoilDemo />} minHeight={1080}>
        <Prose>
          Albert Einstein opened his paper of 1905, <em>On the Electrodynamics of Moving Bodies</em>, with this experiment. If the magnet moves, the textbooks said, an electric field arises and drives the current. If the coil moves there is no electric field, and a force on the moving charges does it. The two explanations have nothing in common, but the current is the same.
        </Prose>
        <Prose>
          He took the agreement seriously. If only the relative motion shows, there is no such thing as being truly at rest, and the split between electric and magnetic must depend on who is looking.
        </Prose>
      </DemoSection>

      <DemoSection title="Ride Along the Wire" try="Set your speed equal to the charge’s and count the ions and electrons again." demo={<RideTheWireDemo />} minHeight={1140}>
        <Prose>
          A wire with a current in it is neutral, and pushes only on charges that move. Now move with the charge. For you it is at rest, and nothing magnetic can touch it, but it is still pushed. The answer lies in how lengths change with motion: moving rows of charges are closer together by the factor
        </Prose>
        <Formula>γ = 1 / √(1 − v²/c²)</Formula>
        <DeepDive title="The two pushes compared" accentColor="purple">
          <TheoremProof kind="Theorem" name="A magnetic force in one frame is an electric force in another" accent="purple" statement={<>Let the charge q and the electrons move at the same speed v beside a wire with λ coulombs of ions to the metre. The magnetic force F found by someone beside the wire becomes, for someone riding with the charge, an electric force γF.</>}>
            <p>
              Beside the wire, ions and electrons both have λ to the metre, and the current is λv. Its field at distance r is μ<sub>0</sub>λv/2πr, so the force has size
            </p>
            <Formula>
              F = q v² μ<sub>0</sub>λ / 2πr
            </Formula>
            <p>
              Riding along, the ions stream past and are packed closer: γλ to the metre. The electrons, now at rest, are spread out to λ/γ, since their λ was already the crowded figure. The wire has a net charge of
            </p>
            <Formula>
              λ(γ − 1/γ) = γλ(1 − 1/γ²) = γλ v²/c²
            </Formula>
            <p>
              Its electric field at r is that over 2πε<sub>0</sub>r. Since 1/(ε<sub>0</sub>c²) = μ<sub>0</sub>, the force is γ q v² μ<sub>0</sub>λ/2πr = γF. The factor γ is just what relativity expects of a force across the motion, because the two observers’ clocks run differently.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Mixing the Fields" try="Drag your velocity round the dial until the looping flight closes into a circle." demo={<FieldMixerDemo />} minHeight={1080}>
        <Prose>
          The rule for a general motion mixes the two. The parts of the fields along the motion are the same for both observers. The parts across it become
        </Prose>
        <Formula>
          E′ = γ(E + v × B) &nbsp;&nbsp;and&nbsp;&nbsp; B′ = γ(B − v × E/c²)
        </Formula>
        <Prose>
          So electric and magnetic fields are two views of one thing, much as the length and width of a box are two views of a shape that you can walk round. Two combinations come out the same from every side, E² − c²B² and E · B, and they decide what no change of view can alter. Light has both equal to zero.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Observers who move past each other see different electric and magnetic fields and the same events.</li>
          <li>The magnetic force of a current can be understood as electricity plus the shrinking of lengths.</li>
          <li>A field that is purely electric for one observer is partly magnetic for another. E² − c²B² and E · B are the same for all.</li>
          <li>Maxwell’s equations already obeyed relativity, forty years before anyone knew what that meant.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/magnetic-fields" className={LINK}>
            Magnetic Fields
          </Link>
          , <ModuleLink href="/relativity/lorentz">Lorentz Transformations</ModuleLink> for lengths and clocks, and <ModuleLink href="/yang-mills/electromagnetism-as-a-gauge-theory">Electromagnetism as a Gauge Theory</ModuleLink>.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
