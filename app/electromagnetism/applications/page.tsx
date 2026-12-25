import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { PoyntingVectorDemo } from '@/components/Electromagnetism/Energy/PoyntingVectorDemo';
import { LCCircuitDemo } from '@/components/Electromagnetism/Energy/LCCircuitDemo';
import { StandingWavesDemo } from '@/components/Electromagnetism/Energy/StandingWavesDemo';

export const metadata: Metadata = {
  title: 'Energy in the Field | Electromagnetism | MathAtlas',
  description:
    'Follow the energy of a circuit from battery to lamp through the empty space beside the wires, pass it between two tuned coils, and measure the speed of light with a microwave oven and some cheese.',
};

export default function EnergyPage() {
  return (
    <ElectromagnetismPageLayout slug="applications">
      <PageHeader title="Energy in the Field" theme="purple">
        <p>
          Connect a lamp to a battery and it lights. The energy went from one to the other, but by what road? The electrons in the wire drift more slowly than a snail, and as many come back as go out. The fields around the wire give the answer.
        </p>
      </PageHeader>

      <DemoSection title="The Road from Battery to Lamp" try="Drag a lamp round the circuit, or squeeze the loop, and count the streams that arrive." demo={<PoyntingVectorDemo />} minHeight={1040}>
        <Prose>
          John Henry Poynting showed in 1884 that wherever there are both an electric and a magnetic field, energy is on the move, at right angles to the two of them:
        </Prose>
        <Formula>
          S = E × B / μ<sub>0</sub> &nbsp; watts per square metre
        </Formula>
        <Prose>
          Around a circuit the battery makes an electric field and the current makes a magnetic one. Together they carry the energy through the space outside the metal. The wires are there to shape the fields.
        </Prose>
        <DeepDive title="Why the streams follow lines of equal potential" accentColor="purple">
          <TheoremProof kind="Theorem" name="Each volt carries its own share of the power" accent="purple" statement={<>In this tall circuit, the energy that flows between the lines of potential V<sub>1</sub> and V<sub>2</sub> is I(V<sub>1</sub> − V<sub>2</sub>) for each metre of height, wherever the lines go.</>}>
            <p>
              The current climbs nowhere, so the circuit acts like a very long solenoid. Inside, B points straight up or down and has the same size everywhere, μ<sub>0</sub>I, where I is the current for each metre of height. Then S = E × B/μ<sub>0</sub> lies in the plane, has size EI, and is at right angles to E. Lines at right angles to E are the lines of equal potential.
            </p>
            <p>
              Take two of them, a small distance d apart, with potentials that differ by δV. Then E = δV/d, and the flow through the gap is EI × d = I δV. The distance has cancelled, so the flow is the same all along. A lamp with a voltage V across it catches every line within that range, and receives IV, just as the circuit rules say.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Across the Gap" try="Slide the second coil away. Then put the coils a little out of tune." demo={<LCCircuitDemo />} minHeight={1180}>
        <Prose>
          A coil keeps energy in its magnetic field and a capacitor keeps it in its electric field. Join the two and the energy swings from one to the other and back, at a rate fixed by their sizes:
        </Prose>
        <Formula>
          f = 1 / (2π√(LC))
        </Formula>
        <Prose>
          Put a second circuit nearby, tuned to the same rate, and the small part of the flux that reaches it is enough. Every cycle adds a little push in step with the last. A radio picks out one station from hundreds in the same way, and so do cards that pay at a touch and pads that charge a phone.
        </Prose>
      </DemoSection>

      <DemoSection title="Hot Spots" try="Lay the ruler from the middle of one melted patch to the next. Then let the plate turn." demo={<StandingWavesDemo />} minHeight={1000}>
        <Prose>
          Shut waves in a metal box and they pass through their own reflections. In some places crests always meet crests and the field swings strongly. In others crests always meet troughs and it stays near zero. Food warms where the field is strong, as its water molecules try to turn with it and jostle their neighbours.
        </Prose>
        <Prose>
          Percy Spencer worked on radar at Raytheon, and the company applied for a patent on cooking with microwaves in October 1945. The turntable is there because of the pattern you see here. Never run a microwave oven empty or open: the walls and the mesh in the door keep the waves in.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Energy is stored in fields and moves where electric and magnetic fields cross.</li>
          <li>In a circuit it travels beside the wires. Even the heat of a wire enters through its surface.</li>
          <li>Two circuits in tune can pass energy across empty space, though they share only a little flux.</li>
          <li>Waves shut in a box stand still, with strong and weak places about half a wavelength apart.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/currents-and-circuits" className={LINK}>
            Currents and Circuits
          </Link>{' '}
          for the slow electrons, <ModuleLink href="/waves-and-optics/coupled-oscillators">Coupled Oscillators</ModuleLink> for energy that swaps back and forth, and <ModuleLink href="/waves-and-optics/superposition-and-standing-waves">Superposition and Standing Waves</ModuleLink>.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
