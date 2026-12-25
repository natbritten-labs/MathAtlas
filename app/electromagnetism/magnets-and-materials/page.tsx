import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { CompassTableDemo } from '@/components/Electromagnetism/Magnets/CompassTableDemo';
import { HysteresisDemo } from '@/components/Electromagnetism/Magnets/HysteresisDemo';
import { HalbachDemo } from '@/components/Electromagnetism/Magnets/HalbachDemo';

export const metadata: Metadata = {
  title: 'Magnets and Materials | Electromagnetism | MathAtlas',
  description:
    'Compass needles that line one another up, magnetic domains that stick and remember, and rows of magnets that put nearly all of their field on one side.',
};

export default function MagnetsAndMaterialsPage() {
  return (
    <ElectromagnetismPageLayout slug="magnets-and-materials">
      <PageHeader title="Magnets and Materials" theme="purple">
        <p>
          Every electron is a small magnet, partly from its motion in the atom and mostly from its spin. In nearly all materials they cancel. In iron, nickel, cobalt and a few others they agree with their neighbours, and you can feel the result in your hand.
        </p>
      </PageHeader>

      <DemoSection title="A Table of Compasses" try="Drag the bar magnet through the needles, take it away, then knock the table. Try both ways of setting the needles out." demo={<CompassTableDemo />} minHeight={860}>
        <Prose>
          A magnet turns another magnet until they point along the same line of field. Put many together and each one is told where to point by all the rest. They cannot all have their way, so what settles is a compromise: patches that agree within themselves and disagree with the patch next door.
        </Prose>
        <Formula>
          turning force on a magnet of moment m: &nbsp; τ = m × B, &nbsp; energy U = −m · B
        </Formula>
      </DemoSection>

      <DemoSection title="Domains and Memory" try="Watch the loop close, then warm the film past its Curie point and let it cool." demo={<HysteresisDemo />} minHeight={940}>
        <Prose>
          Pierre Weiss proposed in 1907 that iron is divided into domains, each fully magnetised, and that an ordinary nail seems unmagnetic only because its domains cancel. An outside field moves the walls between them. Walls stick, domains resist being turned round, and so the magnetisation depends on where it has been as well as
          on the field now. That lag is called hysteresis.
        </Prose>
        <Prose>
          Going round the loop costs energy, which comes out as heat. Its amount per cubic metre is the area inside the loop.
        </Prose>
        <Formula>
          heat in one cycle = μ<sub>0</sub> ∮ H dM
        </Formula>
        <DeepDive title="Why the area is heat" accentColor="purple">
          <TheoremProof kind="Theorem" name="Warburg’s law" accent="purple" statement={<>Taking a magnet once round a closed loop of field H and magnetisation M turns work μ<sub>0</sub>∮ H dM into heat, for each unit of volume.</>}>
            <p>
              Wind a coil of N turns round a long bar of length l and cross-section A, and let the current be I. The field it makes is H = NI/l. If the magnetisation changes, the flux through each turn changes with it, and the coil feels a voltage N A dB/dt with B = μ<sub>0</sub>(H + M). The
              source does work at the rate
            </p>
            <Formula>
              I · N A dB/dt = (lA) H dB/dt
            </Formula>
            <p>
              Per unit of volume that is H dB = μ<sub>0</sub> H dH + μ<sub>0</sub> H dM. Round a closed loop the first part is the change of μ<sub>0</sub>H<sup>2</sup>/2, which returns to where it began, so it adds up to nothing. The bar too is back in its first state and has stored nothing. All of μ<sub>0</sub>∮ H dM
              must have left as heat.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Magnet with One Side" try="Choose “All up”, then tap the blocks until the field has moved to one side." demo={<HalbachDemo />} minHeight={960}>
        <Prose>
          The flat magnets that hold notes to a refrigerator grip on one face and hardly at all on the other. They are magnetised in stripes whose direction turns round and round along the sheet. The same pattern in strong blocks gives a compact, one-sided field for motors and for the wigglers that make X-rays from electron
          beams.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Magnetism in matter comes from electrons, each a tiny magnet.</li>
          <li>In iron and its like, neighbours agree and form domains. Domains can cancel, and a field from outside can rearrange them.</li>
          <li>A magnet’s state depends on its history. The area of the loop is the heat lost in each cycle.</li>
          <li>Above the Curie point the order is gone, and with it the memory.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/induction-at-work" className={LINK}>
            Induction at Work
          </Link>{' '}
          for the soft cores of transformers, <ModuleLink href="/thermodynamics/the-ising-model">The Ising Model</ModuleLink> for how order is lost at the Curie point, and <ModuleLink href="/quantum-mechanics/spin">Spin</ModuleLink> for the magnet inside an electron.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
