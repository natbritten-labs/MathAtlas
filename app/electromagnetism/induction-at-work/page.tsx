import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { PowerLineDemo } from '@/components/Electromagnetism/Work/PowerLineDemo';
import { EddyBrakeDemo } from '@/components/Electromagnetism/Work/EddyBrakeDemo';
import { InductionHobDemo } from '@/components/Electromagnetism/Work/InductionHobDemo';

export const metadata: Metadata = {
  title: 'Induction at Work | Electromagnetism | MathAtlas',
  description:
    'Send power across a country with transformers, stop a swinging metal plate with a magnet and defeat it with slots, and find out which pans work on an induction hob.',
};

export default function InductionAtWorkPage() {
  return (
    <ElectromagnetismPageLayout slug="induction-at-work">
      <PageHeader title="Induction at Work" theme="purple">
        <p>
          A changing magnetic field makes a voltage in whatever conductor it meets: in a second coil, where it carries a city’s power, or in the body of the metal itself, where it can be a nuisance, a brake or a stove.
        </p>
      </PageHeader>

      <DemoSection title="Across the Country" try="Take away the transformer’s advantage: bring the turns down to 200 and see what the wire has to carry." demo={<PowerLineDemo />} minHeight={980}>
        <Prose>
          A transformer is two coils on one ring of iron. Alternating current in the first makes a flux that rises and falls in the ring, and every turn of either coil feels the same voltage from it. So the voltages are in the ratio of the turns, and since no power is made in the iron, the currents are in the opposite ratio.
        </Prose>
        <Formula>
          V<sub>2</sub>/V<sub>1</sub> = N<sub>2</sub>/N<sub>1</sub>, &nbsp; loss in the line = I<sup>2</sup>R = (P/V)<sup>2</sup>R
        </Formula>
        <Prose>
          In August 1891 a waterfall at Lauffen in Germany lit lamps at an exhibition in Frankfurt, 175 km away, at 15,000 volts. About three quarters of the power arrived. It settled an argument over whether electricity could be sent so far, and helped alternating current to win.
        </Prose>
        <DeepDive title="How a transformer knows what is asked of it" accentColor="purple">
          <TheoremProof kind="Claim" name="An ideal transformer" accent="purple" statement={<>If all the flux passes through both coils and takes almost no current to make, then V<sub>2</sub>/V<sub>1</sub> = N<sub>2</sub>/N<sub>1</sub> and N<sub>1</sub>I<sub>1</sub> = N<sub>2</sub>I<sub>2</sub>.</>}>
            <p>
              Let Φ be the flux round the ring. The voltage across a coil of N turns with negligible resistance is N dΦ/dt. Divide one by the other, and dΦ/dt cancels, which gives the ratio of voltages.
            </p>
            <p>
              The first coil is held at the voltage of the supply, so dΦ/dt is fixed at V<sub>1</sub>/N<sub>1</sub>, and the flux must follow the same rise and fall whatever is connected. When current I<sub>2</sub> begins to flow in the second coil it pushes against that flux with N<sub>2</sub>I<sub>2</sub>
              ampere-turns. The flux cannot change, so the first coil must draw an extra current that pushes back equally: N<sub>1</sub>I<sub>1</sub> = N<sub>2</sub>I<sub>2</sub>. Multiply the two results and V<sub>1</sub>I<sub>1</sub> = V<sub>2</sub>I<sub>2</sub>. What the town draws, the station feels.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Invisible Brake" try="Let the solid plate swing. Then cut it, with the presets or your finger, until it swings freely again." demo={<EddyBrakeDemo />} minHeight={1000}>
        <Prose>
          Move a sheet of metal into a field and currents whirl inside it. They are called eddy currents, and the force on them always opposes the motion. A magnet that would not pick up an aluminium plate at all can stop it dead.
        </Prose>
        <Prose>
          Where they are unwelcome the cure is to spoil their path. The iron in every transformer and motor is built from thin sheets, each coated so that no current can cross from one to the next.
        </Prose>
      </DemoSection>

      <DemoSection title="Cooking with a Field" try="Compare iron with copper. Then make the copper base thinner and thinner." demo={<InductionHobDemo />} minHeight={1100}>
        <Prose>
          An induction hob has no hot plate. A flat coil under the glass carries a current that alternates tens of thousands of times a second, and the pan heats itself. The current it stirs up stays near the surface facing the coil, within a skin whose depth depends on the metal and the frequency:
        </Prose>
        <Formula>
          skin depth δ = √(2ρ/ωμ), &nbsp; heat per square metre ≈ ½H<sup>2</sup> ρ/δ
        </Formula>
        <Prose>
          It is an odd contest. The good conductor loses, because current runs through it without effort. Magnetic metals win twice: their resistance is higher, and their large μ forces the current into a thinner skin.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Transformers trade current for voltage. Ten times the voltage means a hundredth of the loss in the same wire.</li>
          <li>Currents whirl in any metal that meets a changing field. They brake its motion and warm it.</li>
          <li>Slots and thin sheets stop them by leaving no wide loops.</li>
          <li>Fast alternating currents keep to the skin of a metal, and a thin skin is what heats a pan.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/motors-and-generators" className={LINK}>
            Motors and Generators
          </Link>{' '}
          for where the power comes from, <Link href="/electromagnetism/magnets-and-materials" className={LINK}>Magnets and Materials</Link> for the iron in the core, and <ModuleLink href="/waves-and-optics/damping-and-resonance">Damping and Resonance</ModuleLink> for how a braked swing dies away.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
