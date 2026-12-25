import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { TrappedParticleDemo } from '@/components/Electromagnetism/Particles/TrappedParticleDemo';
import { CyclotronDemo } from '@/components/Electromagnetism/Particles/CyclotronDemo';
import { CosmicRayDemo } from '@/components/Electromagnetism/Particles/CosmicRayDemo';

export const metadata: Metadata = {
  title: 'Moving Charges | Electromagnetism | MathAtlas',
  description:
    'Follow a proton as it spirals, bounces and drifts round the Earth in the Van Allen belts, keep a cyclotron in tune, and see why cosmic rays come down near the magnetic poles.',
};

export default function MovingChargesPage() {
  return (
    <ElectromagnetismPageLayout slug="moving-charges">
      <PageHeader title="Moving Charges" theme="purple">
        <p>
          A magnetic field turns a moving charge without ever speeding it up. That one rule can hold a particle for years, wind it up to high energy a little at a time, or keep it from reaching the ground.
        </p>
      </PageHeader>

      <DemoSection title="Caught by the Earth" try="Let the proton run and watch three motions at once. Then lower the angle until it no longer turns back in time." demo={<TrappedParticleDemo />} minHeight={1040}>
        <Prose>
          In 1958 James Van Allen’s Geiger counter on Explorer 1, the first American satellite, fell silent over some parts of its orbit. It had been swamped. The Earth is wrapped in belts of fast particles that its magnetic field has caught, and each particle circles a field line many times a second,
          bounces between north and south, and slowly drifts all the way round the planet.
        </Prose>
        <Formula>
          v<sub>⊥</sub><sup>2</sup>/B stays nearly constant, so it turns back where B = B<sub>0</sub>/sin<sup>2</sup> α
        </Formula>
        <Prose>
          Here α is the angle between the motion and the field line at the equator, where the field is B<sub>0</sub>. A magnetic bottle in a laboratory, with a strong coil at each end, holds a hot gas in the same way and leaks in the same way, through the ends, by the particles that fly too nearly along the axis.
        </Prose>
        <DeepDive title="Why a stronger field turns it back" accentColor="purple">
          <TheoremProof kind="Claim" name="The magnetic mirror" accent="purple" statement={<>If the field changes little over one turn, mv<sub>⊥</sub><sup>2</sup>/2B stays the same as the particle moves along the field.</>}>
            <p>
              Let the field point along z and grow slowly with z. No line begins or ends in space, so the lines must close in, and at distance r from the axis the field has a small inward part, B<sub>r</sub> = −(r/2) dB/dz. A particle circling the axis with radius r = mv<sub>⊥</sub>/|q|B
              feels a force along z from it, of size |q|v<sub>⊥</sub>B<sub>r</sub>:
            </p>
            <Formula>
              m dv<sub>z</sub>/dt = −(mv<sub>⊥</sub><sup>2</sup>/2B) dB/dz = −μ dB/dz
            </Formula>
            <p>
              Multiply by v<sub>z</sub>. The energy of motion along the field changes at the rate −μ dB/dt, where dB/dt is the change the particle meets as it moves. The magnetic force does no work, so the energy across the field, ½mv<sub>⊥</sub><sup>2</sup> = μB, must grow at the rate μ dB/dt.
              But d(μB)/dt = μ dB/dt + B dμ/dt, and so dμ/dt = 0.
            </p>
            <p>
              At the turning point all the motion is across the field. The speed v never changed, so v<sup>2</sup>/B there equals v<sup>2</sup> sin<sup>2</sup> α/B<sub>0</sub> at the start, and B = B<sub>0</sub>/sin<sup>2</sup> α.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Cyclotron" try="Move the magnet off its setting and watch the spiral fail. Then try the large machine, and look for the best it can do." demo={<CyclotronDemo />} minHeight={960}>
        <Prose>
          To make a proton hit an atom hard you can use millions of volts, or you can use a modest voltage many times over. Ernest Lawrence saw how in 1929. In a steady magnetic field a proton takes the same time for every circle, however fast it goes:
        </Prose>
        <Formula>
          time for one turn = 2πm/qB
        </Formula>
        <Prose>
          So let it circle inside two hollow metal halves, and reverse the voltage between them at just that rhythm. The proton is pushed each time it crosses the gap. The trick runs out when the proton is fast enough for relativity to matter. Hospitals still use cyclotrons to make short-lived isotopes for medical scans.
        </Prose>
      </DemoSection>

      <DemoSection title="Rain from Space" try="Raise the energy and watch the orange landings spread from the poles to the equator." demo={<CosmicRayDemo />} minHeight={1050}>
        <Prose>
          Cosmic rays are nuclei, mostly protons, that arrive from outside the solar system. In 1927 the Dutch physicist Jacob Clay carried an instrument by ship between Java and the Netherlands and found them weaker near the equator. That was a clue to what they are: light would not have cared about the Earth’s magnetism.
        </Prose>
        <Prose>
          The paths had already been worked out. From 1903 the Norwegian Carl Størmer spent years computing by hand how charges move round a magnetic dipole, hoping to explain why the aurora keeps to rings around the poles. Its electrons are far weaker than cosmic rays and take a more roundabout way, through the
          magnetic tail that the solar wind draws out behind the Earth, but they too come down along the field lines.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A magnetic field changes the direction of a charge and never its energy.</li>
          <li>A field that grows stronger along its lines acts as a mirror. Two mirrors make a trap.</li>
          <li>A slow charge takes the same time for every circle, whatever its speed. The cyclotron depends on it, and relativity sets its limit.</li>
          <li>The Earth’s field turns away weak cosmic rays near the equator and lets them in near the poles.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/magnetic-fields" className={LINK}>
            Magnetic Fields
          </Link>{' '}
          for the force itself, and <ModuleLink href="/relativity/lorentz">Lorentz Transformations</ModuleLink> for the speed limit that spoils a large cyclotron.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
