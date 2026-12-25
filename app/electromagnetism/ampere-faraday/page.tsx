import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { AmperesLawDemo } from '@/components/Electromagnetism/Induction/AmperesLawDemo';
import { FaradayInductionDemo } from '@/components/Electromagnetism/Induction/FaradayInductionDemo';
import { LenzsLawDemo } from '@/components/Electromagnetism/Induction/LenzsLawDemo';

export const metadata: Metadata = {
  title: 'Ampère’s and Faraday’s Laws | Electromagnetism | MathAtlas',
  description:
    'Draw a loop round some wires and count the current inside it, shake a magnet in a coil to light a lamp, and watch a magnet sink slowly down a copper pipe.',
};

export default function AmpereFaradayPage() {
  return (
    <ElectromagnetismPageLayout slug="ampere-faraday">
      <PageHeader title="Ampère’s and Faraday’s Laws" theme="purple">
        <p>
          Two laws about walking round a loop. Add up the magnetic field along the way and you learn how much current passes through. Add up the electric field and you learn how fast the magnetic field inside is changing. The second one runs nearly every power station on Earth.
        </p>
      </PageHeader>

      <DemoSection title="Ampère’s Law" try="Draw your own loop round the wires, as crooked as you like, and compare the two numbers." demo={<AmperesLawDemo />} minHeight={1000}>
        <Prose>
          Walk once round a closed path. At every step multiply the length of the step by the part of the field that points along it, and keep a running sum. The total does not depend on the shape of the path. It counts the current that goes through it:
        </Prose>
        <Formula>
          ∮ B · dl = μ<sub>0</sub> I<sub>enclosed</sub>
        </Formula>
        <DeepDive title="Why only the enclosed current counts" accentColor="purple">
          <TheoremProof kind="Theorem" name="Ampère’s law for straight wires" accent="purple" statement={<>For any closed path in a plane crossed at right angles by long straight wires, ∮ B · dl is μ<sub>0</sub> times the sum of each current multiplied by the number of times the path goes round it.</>}>
            <p>
              Take one wire. At distance r its field is μ<sub>0</sub>I/2πr and points along the circle round the wire. A step dl of the path moves some way outwards, which does not count, and some way r dφ along the circle, where dφ is the angle it turns through as seen from the wire. So
            </p>
            <Formula>
              B · dl = (μ<sub>0</sub>I/2πr) · r dφ = (μ<sub>0</sub>I/2π) dφ
            </Formula>
            <p>
              The distance has cancelled. The sum round the path is μ<sub>0</sub>I/2π times the whole angle turned about the wire. A closed path comes back to where it began, so that angle is 2π for each time round, and zero if the wire is outside. Fields add, so several wires simply contribute their own terms.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Faraday’s Discovery" try="Take the magnet in your hand and shake it through the coil until both lamps flash." demo={<FaradayInductionDemo />} minHeight={1080}>
        <Prose>
          If a current makes magnetism, should magnetism not make a current? Michael Faraday looked for years for a steady one and found nothing. In the autumn of 1831 he noticed that his needle kicked only at the moment a current was switched on or off. A magnetic field does nothing by being there. It has to change.
        </Prose>
        <Formula>
          voltage round a loop = −dΦ/dt, &nbsp; Φ = flux of B through it
        </Formula>
        <Prose>With N turns, the loop is gone round N times and the voltage is N times as large.</Prose>
      </DemoSection>

      <DemoSection title="Why It Falls So Slowly" try="Drop the magnet, then change the metal. Then slit the pipe." demo={<LenzsLawDemo />} minHeight={1080}>
        <Prose>
          The minus sign in Faraday’s law is named after Heinrich Lenz, who gave the rule in 1834: the current that a change stirs up always acts against the change. It could not be otherwise. If the currents in the pipe helped the magnet along, it would go faster, stir up more current, and give away energy without end.
        </Prose>
        <Prose>
          Falling steadily, the magnet gains no speed, and all the energy that gravity gives it goes into warming the pipe.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The magnetic field added up round a closed path equals μ<sub>0</sub> times the steady current through it.</li>
          <li>A changing magnetic flux makes a voltage round its edge. The faster the change and the more turns, the more volts.</li>
          <li>The current it drives opposes the change. That is conservation of energy at work.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/maxwell-equations" className={LINK}>
            Maxwell’s Equations
          </Link>{' '}
          for the term that Ampère’s law lacks when currents are not steady, <Link href="/electromagnetism/motors-and-generators" className={LINK}>Motors and Generators</Link> for what engineers made of Faraday’s law, and{' '}
          <ModuleLink href="/vector-calculus/stokes-and-divergence">Stokes and the Divergence Theorem</ModuleLink> for the step from loops to points.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
