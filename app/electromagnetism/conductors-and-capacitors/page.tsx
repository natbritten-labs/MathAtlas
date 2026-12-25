import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { FieldPainterDemo } from '@/components/Electromagnetism/Conductors/FieldPainterDemo';
import { ImageChargeDemo } from '@/components/Electromagnetism/Conductors/ImageChargeDemo';
import { LightningDemo } from '@/components/Electromagnetism/Conductors/LightningDemo';

export const metadata: Metadata = {
  title: 'Conductors and Capacitors | Electromagnetism | MathAtlas',
  description:
    'Paint metal and glass and see the electric field settle around them, find the image charge behind a sheet of metal, and grow lightning that is drawn to a rod.',
};

export default function ConductorsPage() {
  return (
    <ElectromagnetismPageLayout slug="conductors-and-capacitors">
      <PageHeader title="Conductors and Capacitors" theme="purple">
        <p>
          In a metal some of the electrons are free to go where they are pushed. They move until nothing pushes them any more. So a metal at rest has no field inside it, and from that one fact come capacitors, screened cables and lightning rods.
        </p>
      </PageHeader>

      <DemoSection title="Paint Some Metal" try="Start from the needle, then paint your own shapes in metal and glass and move the orange probe about." demo={<FieldPainterDemo />} minHeight={960}>
        <Prose>
          If there were a field inside the metal, its electrons would still be moving. If any part of it were at a higher potential than another, they would flow between the two. So the whole piece is at one potential, the field just outside points straight out from the surface, and any extra charge
          lies on the surface.
        </Prose>
        <Prose>
          Two pieces of metal with opposite charges make a capacitor. Its capacitance C says how much charge it holds for each volt between them. For two plates of area A a small distance d apart, filled with something of relative permittivity κ:
        </Prose>
        <Formula>
          Q = CV, &nbsp; C = κε<sub>0</sub>A/d, &nbsp; energy = ½CV<sup>2</sup>
        </Formula>
        <Prose>
          Between the metals the potential obeys Laplace’s equation: at every point it is the average of its surroundings. The solver behind this picture does nothing else, over and over, until every cell agrees with its neighbours. The same equation shapes{' '}
          <ModuleLink href="/complex-analysis/harmonic-functions">harmonic functions</ModuleLink> in mathematics.
        </Prose>
      </DemoSection>

      <DemoSection title="The Charge That Is Not There" try="Bring the charge close to the metal, then look behind the surface." demo={<ImageChargeDemo />} minHeight={880}>
        <Prose>
          Working out how charge spreads over a metal surface sounds hard. William Thomson, later Lord Kelvin, found a trick in the 1840s. Forget the metal and put an extra charge where the metal was, chosen so that the surface comes out at zero volts. Outside, the field has to be the right one,
          because there is only one that fits.
        </Prose>
        <DeepDive title="Why only one field fits" accentColor="purple">
          <TheoremProof
            kind="Theorem"
            name="Uniqueness"
            accent="purple"
            statement={<>In a region without charge, the potential is settled completely by its values on the boundary.</>}
          >
            <p>
              Suppose two potentials V and W both fit: they agree on the boundary, and at each point inside each one is the average of its values over any small sphere around that point. Their difference D = V − W then has the same averaging property and is zero on the boundary.
            </p>
            <p>
              Where could D be largest? If at a point inside, then D there equals its average over a small sphere, and since no value on the sphere is larger they must all be equal to it. Spreading out sphere by sphere, D has that same largest value all the way to the
              boundary, where it is zero. So D is nowhere above zero. The same argument for the smallest value shows that it is nowhere below, and V = W.
            </p>
          </TheoremProof>
          <p>With several charges outside, the argument is the same: the difference of the two potentials has no charge in it at all.</p>
        </DeepDive>
        <Formula>
          pull of a flat sheet = (1/4πε<sub>0</sub>) q<sup>2</sup>/(2d)<sup>2</sup>
        </Formula>
      </DemoSection>

      <DemoSection title="Lightning" try="Watch a few bolts come down, then drag the top of the rod up, down and sideways." demo={<LightningDemo />} minHeight={860}>
        <Prose>
          Air is an insulator until the field reaches about 3 million volts per metre. Then electrons are torn loose, crash into molecules, tear out more, and the air turns into a conductor. The conducting thread has a sharp tip, the field is strongest there, and so it grows on from its own tip.
        </Prose>
        <Prose>
          Benjamin Franklin suggested in 1750 that a pointed iron rod could draw the electricity out of a cloud. In May 1752 Thomas-François Dalibard put one up at Marly, near Paris, and sparks were drawn from it as a storm passed. Rods joined to the ground by a thick wire have guarded buildings ever
          since.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Metal at rest has no field inside, one potential throughout, and its charge on the surface.</li>
          <li>The field is strongest where a surface is sharply curved, and a closed metal box keeps outside fields out.</li>
          <li>Capacitance is charge per volt. It grows with area, shrinks with the gap, and rises when an insulator fills the gap.</li>
          <li>Boundary values settle the potential completely, and so an imagined charge behind the surface can stand in for the metal.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/gauss-law" className={LINK}>
            Gauss’s Law
          </Link>{' '}
          for why a shell has no field inside, and <ModuleLink href="/how-computers-work/switches-and-transistors">Switches and Transistors</ModuleLink> for a capacitor that decides whether a current flows.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
