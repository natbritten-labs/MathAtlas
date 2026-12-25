import React from 'react';
import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { CircuitBenchDemo } from '@/components/Electromagnetism/Circuits/CircuitBenchDemo';
import { PinballElectronsDemo } from '@/components/Electromagnetism/Circuits/PinballElectronsDemo';
import { AnyShapeDemo } from '@/components/Electromagnetism/Circuits/AnyShapeDemo';

export const metadata: Metadata = {
  title: 'Currents and Circuits | Electromagnetism | MathAtlas',
  description:
    'Build circuits from resistors, coils, capacitors, diodes and switches and watch them on an oscilloscope, follow electrons bouncing through a metal, and measure the resistance of a sheet of any shape.',
};

export default function CurrentsPage() {
  return (
    <ElectromagnetismPageLayout slug="currents-and-circuits">
      <PageHeader title="Currents and Circuits" theme="purple">
        <p>
          A battery keeps one end of a wire at a higher potential than the other, so the charges in the wire never come to rest. They drift, and the drift is a current. Two bookkeeping rules and the law of each part are enough to work out any circuit.
        </p>
      </PageHeader>

      <DemoSection title="A Circuit Bench" try="Watch the first circuit, then tap parts to change them, or clear the board and build your own." demo={<CircuitBenchDemo />} minHeight={1180}>
        <Prose>
          Current is charge per second, and an ampere is a coulomb a second. Gustav Kirchhoff wrote down the two rules in 1845, while he was a student. Charge does not pile up, so the currents into any junction add up to zero. Potential is a height, so the voltages round any loop add up to zero.
        </Prose>
        <Formula>
          resistor V = IR, &nbsp; capacitor I = C dV/dt, &nbsp; coil V = L dI/dt
        </Formula>
        <Prose>
          The capacitor and the coil are what make circuits interesting, because they remember. A capacitor will not let its voltage jump and a coil will not let its current jump. Join the two and energy swings between them like a pendulum, 1/(2π√(LC)) times a second.
        </Prose>
        <DeepDive title="How the solver steps through time" accentColor="purple">
          <TheoremProof
            kind="Theorem"
            name="Charging through a resistor"
            accent="purple"
            statement={
              <>
                An empty capacitor joined to a battery of voltage V<sub>0</sub> through a resistance R reaches V(t) = V<sub>0</sub>(1 − e<sup>−t/RC</sup>).
              </>
            }
          >
            <p>
              The current is C dV/dt, and it is also (V<sub>0</sub> − V)/R. So the gap g = V<sub>0</sub> − V obeys dg/dt = −g/RC: it shrinks at a rate proportional to itself. That is an exponential, g = V<sub>0</sub>e<sup>−t/RC</sup>, since the gap was V<sub>0</sub> at the start.
            </p>
          </TheoremProof>
          <p>
            For a circuit with many parts the bench replaces each capacitor, over a step of length h, by a resistor of h/2C with a small battery that carries its memory. Every step then becomes a set of linear equations for the voltages at the terminals. The method is called modified nodal analysis, and circuit simulators used in industry are built round it.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="What Resistance Is" try="Follow a pale track for a while, then let the bench measure the current at six different pushes." demo={<PinballElectronsDemo />} minHeight={860}>
        <Prose>
          A steady push should make a free electron go faster and faster. In a metal it is hit so often that it never gets far. It gains a little sideways speed between one collision and the next and then loses it, so its average drift is proportional to the push. Georg Ohm found the
          proportion by experiment in the 1820s. Drude’s bouncing electrons, in 1900, gave a reason.
        </Prose>
        <Prose>
          The light still comes on at once, because the wire is full of electrons already and the field that sets them all moving travels at close to the speed of light. How electrons really get about in a crystal is a quantum question:{' '}
          <ModuleLink href="/quantum-mechanics/from-atoms-to-solids">From Atoms to Solids</ModuleLink> follows it up.
        </Prose>
      </DemoSection>

      <DemoSection title="Any Shape at All" try="Cut the sheet into a stranger shape, and check that the third figure hardly changes." demo={<AnyShapeDemo />} minHeight={820}>
        <Prose>
          To measure how well a new material conducts, you would like a neat rectangular bar. In 1958 Leo van der Pauw, at the Philips laboratories, showed that a flake of any outline will do. Put four small contacts on the rim, take two readings, and solve one equation:
        </Prose>
        <Formula>
          e<sup>−πR<sub>1</sub>/R</sup> + e<sup>−πR<sub>2</sub>/R</sup> = 1
        </Formula>
        <Prose>
          The reason is that potentials in a flat sheet survive any{' '}
          <ModuleLink href="/complex-analysis/conformal">conformal map</ModuleLink>, which can turn one shape without holes into any other. The equation is easy to check on a half plane, so it holds on everything. Laboratories measure semiconductors this way every day.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Currents into a junction add to zero, and voltages round a loop add to zero.</li>
          <li>Resistors turn electrical energy into heat; capacitors store it in an electric field and coils in a magnetic one.</li>
          <li>Ohm’s law comes from collisions: electrons drift at an average speed proportional to the push.</li>
          <li>Two readings at the rim give the resistance of a flat sheet of any shape without holes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/how-computers-work/switches-and-transistors">Switches and Transistors</ModuleLink> for circuits that compute, <ModuleLink href="/fourier/filtering">Filtering</ModuleLink> for what a resistor and capacitor do to sound, and{' '}
          <ModuleLink href="/waves-and-optics/damping-and-resonance">Damping and Resonance</ModuleLink> for the ringing circuit’s mechanical twin.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
