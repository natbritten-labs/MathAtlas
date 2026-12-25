import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { ShakenChargeDemo } from '@/components/Electromagnetism/Radiation/ShakenChargeDemo';
import { SuddenStopDemo } from '@/components/Electromagnetism/Radiation/SuddenStopDemo';
import { PhasedArrayDemo } from '@/components/Electromagnetism/Radiation/PhasedArrayDemo';

export const metadata: Metadata = {
  title: 'Radiation and Antennas | Electromagnetism | MathAtlas',
  description:
    'Take hold of a charge and shake it, watch the kinks in its field run out at the speed of light, stop one dead, and steer a beam from a row of aerials that never move.',
};

export default function RadiationPage() {
  return (
    <ElectromagnetismPageLayout slug="radiation-and-antennas">
      <PageHeader title="Radiation and Antennas" theme="purple">
        <p>
          A charge at rest has a field that points away from it, out to any distance. Move the charge, and the far parts of the field cannot know at once. The news spreads at the speed of light, and the join between the old field and the new one is a wave.
        </p>
      </PageHeader>

      <DemoSection title="Shake a Charge" try="Take hold of the charge, flick it, hold it still, and watch what leaves." demo={<ShakenChargeDemo />} minHeight={1160}>
        <Prose>
          Every point in space responds to where the charge was, and how it was moving, at the moment when light now arriving there set out. Two kinds of field result. One belongs to the charge, goes wherever it goes, and fades as the square of the distance. The other appears only when the charge changes its velocity, and fades just as the distance:
        </Prose>
        <Formula>
          E<sub>wave</sub> = (q / 4πε<sub>0</sub>c²) × (acceleration across the line of sight, at the earlier time) / R
        </Formula>
        <Prose>
          At ten times the distance the first is a hundred times weaker and the second only ten. Far enough away only the wave is left, and it is why a radio works at all. Heinrich Hertz made and caught such waves across a room in Karlsruhe in the late 1880s.
        </Prose>
      </DemoSection>

      <DemoSection title="Stopped Dead" try="Drag the time slider through zero, then try the same at a low speed." demo={<SuddenStopDemo />} minHeight={1000}>
        <Prose>
          Take a single change of velocity and the picture is as simple as it can be: old field outside, new field inside, and a thin shell between them, growing at the speed of light. The energy in the shell stays the same as it grows. It has left the charge for good.
        </Prose>
        <DeepDive title="How strong the kink is" accentColor="purple">
          <TheoremProof
            kind="Theorem"
            name="Larmor’s formula"
            accent="purple"
            statement={
              <>
                A slow charge q with acceleration a gives off power P = q²a² / (6πε<sub>0</sub>c³).
              </>
            }
          >
            <p>
              Let the charge, moving slowly at speed v, stop within a short time τ. Look at a time t much later, along a line at angle θ to the motion. In the shell, of thickness cτ, a field line must shift sideways by the distance between where the charge was going and where it stopped, which is vt sin θ measured across the line. So
            </p>
            <Formula>
              E<sub>across</sub> / E<sub>along</sub> = vt sin θ / cτ
            </Formula>
            <p>
              By Gauss’s law the part along the line is still q/(4πε<sub>0</sub>R²), with R = ct. Put a = v/τ and t = R/c, and one power of R cancels:
            </p>
            <Formula>
              E<sub>across</sub> = q a sin θ / (4πε<sub>0</sub>c²R)
            </Formula>
            <p>
              A wave carries power ε<sub>0</sub>cE² through each square metre. Add it up over the sphere: the average of sin² θ is 2/3, and the area is 4πR², so P = ε<sub>0</sub>c × 4πR² × 2/3 × (qa/4πε<sub>0</sub>c²R)² = q²a²/(6πε<sub>0</sub>c³). The distance has dropped out, as it must if energy is not to be lost on the way.
            </p>
          </TheoremProof>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Beam Steered by Timing" try="Drag the white ring. Then move the aerials more than a wavelength apart." demo={<PhasedArrayDemo />} minHeight={1000}>
        <Prose>
          One small aerial sends its waves nearly everywhere. A row of them, all in step, sends a beam straight ahead, because only there do all the waves arrive together. Delay each aerial a little more than its neighbour and that direction swings round, with nothing moving.
        </Prose>
        <Formula>delay between neighbours = d sin θ / c</Formula>
        <Prose>
          Karl Ferdinand Braun steered a radio beam in this way with three aerials in 1905. Weather and ship radars, mobile phone masts and satellite dishes as flat as a pizza box do it today, thousands of times a second.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>News of a change in a charge’s motion travels outwards at the speed of light. The kink in the field is the radiation.</li>
          <li>Steady motion sends out nothing. Speeding up, slowing down and turning all do.</li>
          <li>The wave fades as one over the distance, more slowly than any field of a charge at rest.</li>
          <li>Many small aerials, timed well, make one large one that can be aimed without moving.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/em-waves" className={LINK}>
            Electromagnetic Waves
          </Link>
          , <ModuleLink href="/waves-and-optics/interference">Interference</ModuleLink> for waves that add and cancel, and <ModuleLink href="/relativity/speed-of-light">The Speed of Light</ModuleLink>.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
