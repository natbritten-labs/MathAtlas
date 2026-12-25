import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { WireMagneticFieldDemo } from '@/components/Electromagnetism/Magnetism/WireMagneticFieldDemo';
import { LorentzForceDemo } from '@/components/Electromagnetism/Magnetism/LorentzForceDemo';
import { CurrentLoopFieldDemo } from '@/components/Electromagnetism/Magnetism/CurrentLoopFieldDemo';

export const metadata: Metadata = {
  title: 'Magnetic Fields | Electromagnetism | MathAtlas',
  description:
    'Bend a wire into any shape in space and watch its magnetic field, weigh the isotopes of real elements with a magnet, and arrange coils until the field between them is even.',
};

export default function MagneticFieldsPage() {
  return (
    <ElectromagnetismPageLayout slug="magnetic-fields">
      <PageHeader title="Magnetic Fields" theme="purple">
        <p>
          In 1820 Hans Christian Oersted noticed that a compass needle swings when a current is switched on beside it. Until then electricity and magnetism had looked like separate subjects. A current makes a magnetic field, and a magnetic field pushes on moving charge.
        </p>
      </PageHeader>

      <DemoSection title="The Field of a Wire" try="Take hold of the wire and bend it. Move the orange compass around it, and drag the background to look from another side." demo={<WireMagneticFieldDemo />} minHeight={920}>
        <Prose>
          Within months of the news from Copenhagen, Jean-Baptiste Biot and Félix Savart had measured how the effect falls away with distance. The law that carries their names says that each short piece dl of the wire adds a field at right angles both to itself and to the line r̂ that joins it to you:
        </Prose>
        <Formula>
          dB = (μ<sub>0</sub>/4π) I dl × r̂ / r<sup>2</sup>, &nbsp; μ<sub>0</sub> ≈ 1.257 × 10<sup>−6</sup> T·m/A
        </Formula>
        <Prose>
          Electric field lines run from charge to charge. Magnetic lines close up on themselves or wander on without end. Nobody has ever found a magnetic charge, a north pole without its south, though people have searched for one in moon rock, in cosmic rays and at every new accelerator.
        </Prose>
        <DeepDive title="A long straight wire" accentColor="purple">
          <TheoremProof kind="Theorem" name="Straight wire" accent="purple" statement={<>An endless straight wire carrying current I makes a field μ<sub>0</sub>I/2πs at distance s, running in circles round the wire.</>}>
            <p>
              A piece dz at height z is √(s<sup>2</sup> + z<sup>2</sup>) away. The cross product picks out the part of dz at right angles to the line of sight, which is dz · s/√(s<sup>2</sup> + z<sup>2</sup>), and its direction, round the wire, is the same for every piece. So the sizes
              simply add:
            </p>
            <Formula>
              B = (μ<sub>0</sub>I/4π) ∫ s dz/(s<sup>2</sup> + z<sup>2</sup>)<sup>3/2</sup>
            </Formula>
            <p>
              This is the integral met for a charged rod. With z = s tan θ it becomes (1/s) ∫ cos θ dθ over all θ from −π/2 to π/2, which is 2/s. The result is μ<sub>0</sub>I/2πs.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Weighing Atoms with a Magnet" try="Sweep the magnet and watch each isotope cross the slit. Then try another element." demo={<LorentzForceDemo />} minHeight={900}>
        <Prose>
          A magnetic field pushes a moving charge sideways, at right angles to its motion and to the field. The push can never speed it up or slow it down, so in an even field the charge goes round in a circle. Hendrik Lorentz wrote the whole force on a charge as one line:
        </Prose>
        <Formula>
          F = q(E + v × B), &nbsp; radius = mv/qB
        </Formula>
        <Prose>
          Ions that have fallen through the same voltage and carry the same charge differ only in mass, and the heavier ones make wider circles. In 1913 J. J. Thomson saw neon make two marks on a photographic plate where he had expected one. Francis Aston built a better instrument after the war and
          showed that most elements are mixtures of isotopes, which brought him the Nobel Prize in Chemistry for 1922.
        </Prose>
      </DemoSection>

      <DemoSection title="Coils" try="Drag the coils in and out and see how large you can make the lilac region, where the field is even." demo={<CurrentLoopFieldDemo />} minHeight={960}>
        <Prose>
          Bend the wire into a ring and its field is gathered up inside. Put rings side by side and the fields join. Experiments often need a field that is the same over a good-sized space, and Hermann von Helmholtz’s answer, two equal rings one radius apart, is still on most laboratory shelves.
        </Prose>
        <Formula>
          at the centre of N turns of radius a: B = μ<sub>0</sub>NI/2a, &nbsp; inside a long coil with n turns per metre: B = μ<sub>0</sub>nI
        </Formula>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Currents make magnetic fields. Every piece of a wire adds its share, falling as 1/r<sup>2</sup>.</li>
          <li>Magnetic field lines have no beginning and no end.</li>
          <li>The magnetic force is q v × B: sideways to the motion, so it turns a charge without changing its speed.</li>
          <li>The radius of the circle is mv/qB, and that lets a magnet sort ions by mass.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/moving-charges" className={LINK}>
            Moving Charges
          </Link>{' '}
          for the same force round a whole planet, <Link href="/electromagnetism/fields-and-relativity" className={LINK}>Fields and Relativity</Link> for where magnetism comes from, and <ModuleLink href="/vector-calculus/vectors-in-space">Vectors in Space</ModuleLink> for the cross product.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
