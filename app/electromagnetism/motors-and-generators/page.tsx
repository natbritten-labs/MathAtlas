import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { MotorDemo } from '@/components/Electromagnetism/Motors/MotorDemo';
import { GeneratorDemo } from '@/components/Electromagnetism/Motors/GeneratorDemo';
import { TurningFieldDemo } from '@/components/Electromagnetism/Motors/TurningFieldDemo';

export const metadata: Metadata = {
  title: 'Motors and Generators | Electromagnetism | MathAtlas',
  description:
    'A working electric motor in three dimensions, a generator you crank by hand, and three still coils whose magnetic field goes round and drags a rotor after it.',
};

export default function MotorsAndGeneratorsPage() {
  return (
    <ElectromagnetismPageLayout slug="motors-and-generators">
      <PageHeader title="Motors and Generators" theme="purple">
        <p>
          A current in a magnetic field is pushed. A wire moved through a magnetic field carries a current. The first fact makes a motor and the second a generator, and any machine that does one does the other at the same time.
        </p>
      </PageHeader>

      <DemoSection title="A Motor" try="Change the load while it runs. Then see what happens without the commutator." demo={<MotorDemo />} minHeight={1080}>
        <Prose>
          The two long sides of the coil carry current in opposite directions, so the field lifts one and presses the other down. That turns the coil, but only until it faces along the field. To keep going, the current has to be reversed every half turn. The commutator does it with nothing but a split ring and two brushes.
        </Prose>
        <Formula>
          torque = N I A B sin θ, &nbsp; the motor’s own voltage = N A B ω sin θ
        </Formula>
        <DeepDive title="Where the electrical energy goes" accentColor="purple">
          <TheoremProof kind="Claim" name="A fair exchange" accent="purple" statement={<>The electrical power spent against the motor’s own voltage equals the mechanical power it delivers, at every instant.</>}>
            <p>
              Let the coil have N turns of area A and let θ be the angle between the field and the way the coil faces. The flux through all its turns is NAB cos θ. When it turns at the rate ω = dθ/dt, Faraday’s law gives a voltage of size
            </p>
            <Formula>
              V<sub>back</sub> = |d(NAB cos θ)/dt| = N A B ω sin θ
            </Formula>
            <p>
              A side of length l, a distance r from the shaft, carries NI and feels the force NIlB. Its lever arm is r sin θ. The two sides together give 2rl · NIB sin θ = N I A B sin θ, because 2rl is the area A. Multiply this torque by ω:
            </p>
            <Formula>
              torque × ω = N I A B ω sin θ = I V<sub>back</sub>
            </Formula>
            <p>
              The battery supplies IV = I V<sub>back</sub> + I<sup>2</sup>R. The first part comes out at the shaft, and the second warms the wire.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Generator" try="Wind the crank yourself with no lamp connected. Connect three lamps and wind it again." demo={<GeneratorDemo />} minHeight={1080}>
        <Prose>
          In 1832, a year after Faraday’s discovery, Hippolyte Pixii built a machine in Paris that made electricity from a crank. Its current ran to and fro, which nobody wanted, and Ampère suggested adding a commutator. Today the to and fro is what fills the grid.
        </Prose>
        <Prose>
          Turning the crank costs effort only when current flows. Light the lamps and the coil becomes a motor working against you. Every power station that spins a turbine feels its customers in this way: when millions of kettles go on, the turbines are harder to turn.
        </Prose>
      </DemoSection>

      <DemoSection title="A Field That Goes Round" try="Swap two wires while it is running, or feed one coil only and give the rotor a push." demo={<TurningFieldDemo />} minHeight={1060}>
        <Prose>
          Galileo Ferraris in Turin and Nikola Tesla in New York both saw, in the 1880s, that alternating currents out of step with one another could make a turning field from coils that stand still. A few years later Mikhail Dolivo-Dobrovolsky built the three-current version with a plain cage for a rotor. It has no brushes to wear out, and most of the
          world’s pumps, fans and factory machines run on it.
        </Prose>
        <Formula>
          cos ωt and two more, each a third of a cycle later, on coils a third of a turn apart: &nbsp; the sum has constant size 3/2 and turns at the rate ω
        </Formula>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A field pushes the two sides of a coil opposite ways. A commutator keeps the push going the same way round.</li>
          <li>A turning motor makes a voltage of its own that opposes the battery. It sets both the speed and the current.</li>
          <li>In a generator the current holds back the hand that makes it. The energy in the wires is the work of that hand.</li>
          <li>Three currents a third of a cycle apart make a field that turns, with no moving contact at all.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/induction-at-work" className={LINK}>
            Induction at Work
          </Link>{' '}
          for the road from the generator to your house, and <ModuleLink href="/waves-and-optics/interference">Interference</ModuleLink> for other things that happen when waves out of step are added.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
