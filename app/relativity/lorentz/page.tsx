import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { SimultaneityBreakdown } from '@/components/Relativity/Frames/SimultaneityBreakdown';
import { BuildABoostDemo } from '@/components/Relativity/Frames/BuildABoostDemo';
import { MinkowskiDiagramBuilder } from '@/components/Relativity/Frames/MinkowskiDiagramBuilder';
import { LengthContractionDemo } from '@/components/Relativity/Frames/LengthContractionDemo';

export const metadata: Metadata = {
  title: 'Lorentz Transformations | Relativity | MathAtlas',
  description:
    'Watch lightning strike a train in two frames at once, build the Lorentz transformation by dragging two points, and measure a rod that will not stand still.',
};

export default function LorentzPage() {
  return (
    <RelativityPageLayout slug="lorentz">
      <PageHeader title="Lorentz Transformations" theme="amber">
        <p>
          Two people pass each other and describe the same events. If they are to agree about light, they cannot agree about what happens “at the same time”. The rule that translates one account into the other fits on one line.
        </p>
      </PageHeader>

      <DemoSection title="Two Worlds, One Set of Events" try="Watch the same two bolts in both worlds, then drag A and B up or down on the diagram." demo={<SimultaneityBreakdown />} minHeight={1150}>
        <Prose>
          This is Einstein’s own picture, a train and two bolts of lightning, from his popular book of 1917. An event is a place and a moment: this bolt, that corner of the train. Everybody agrees on the events and on which flash meets which person
          first. What they do not share is the list of events that count as “now”.
        </Prose>
        <Prose>
          For the platform, now is a level line across the diagram. For the train it is a line tilted by the same angle as the train’s own path. At the speed of a real train the tilt is far too small to notice: across a 200-metre train at 300 km/h
          the disagreement is about 2 × 10<sup>−13</sup> of a second.
        </Prose>
      </DemoSection>

      <DemoSection title="Build the Rule Yourself" try="Drag the two arrows until both rules get a tick. Newton’s answer passes one of them." demo={<BuildABoostDemo />} minHeight={1000}>
        <Prose>
          A change of frame is fixed by two points: where the moving clock is at its first tick, and where the end of the moving ruler lies at the clock’s zero. Two demands pin them down. Light must cover one ruler per tick in both frames, and
          neither frame may be special.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="The Lorentz transformation"
          accent="amber"
          statement={
            <>
              For motion along x at speed v, with γ = 1/√(1 − v²/c²): x′ = γ(x − vt) and t′ = γ(t − vx/c²).
            </>
          }
        >
          <p>
            Use units with c = 1 and the combinations u = t − x and w = t + x. One is constant along light going forward, the other along light going back. Straight lines must stay straight and light must stay light, so u′ = ku and w′ = mw for two
            numbers k and m. Looking back from the other frame swaps the two directions and must undo the change, so km = 1.
          </p>
          <p>
            The moving clock has x = vt and must have x′ = 0, that is u′ = w′: k(1 − v) = m(1 + v). With km = 1 this gives k = √((1 + v)/(1 − v)). Adding and subtracting u′ = ku and w′ = w/k gives the two formulas.
          </p>
        </TheoremProof>
        <Prose>
          The number k is also the Doppler factor: a lamp coming towards you at speed v looks k times quicker. Hendrik Lorentz and Henri Poincaré had these equations before 1905, as a property of electromagnetism. Einstein’s step was to say that
          they are about time and space themselves.
        </Prose>
      </DemoSection>

      <DemoSection title="What Survives" try="Drag the large ring to change the traveller’s speed. Then switch to the traveller’s own drawing." demo={<MinkowskiDiagramBuilder />} minHeight={900}>
        <Formula>
          (cΔt)² − Δx² = (cΔt′)² − Δx′²
        </Formula>
        <Prose>
          In the proof above, u and w are multiplied by k and 1/k, so their product t² − x² never changes. Rotations keep x² + y² and carry points round circles; changes of speed keep t² − x² and carry events along hyperbolas. Hermann Minkowski
          drew this conclusion in 1908: space by itself and time by itself are shadows of one thing.
        </Prose>
        <DeepDive title="Boosts in different directions do not commute" accentColor="amber">
          <p>
            Along one line, boosts add like rapidities. In a plane they do not: a boost along x followed by one along y is a boost in a slanted direction together with a small rotation. An axis carried round a loop of velocities comes back turned,
            and the angle is the area of the loop in the curved space of velocities.
          </p>
          <p>
            Llewellyn Thomas used this in 1926 to repair a missing factor of 2 in the spectrum of hydrogen. The same geometry is drawn in <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Measuring a Rod That Will Not Stop" try="Your two marks are made at different moments. Drag A and B to repair the measurement." demo={<LengthContractionDemo />} minHeight={1050}>
        <Prose>
          To measure something that moves you must say when you look at each end. “At the same time” is the only fair choice, and it means different pairs of events in different frames. That is all there is to length contraction: L = L<sub>0</sub>/γ
          is a statement about simultaneous marks, not about squeezed atoms.
        </Prose>
        <Prose>
          It is also not what you would see. Seeing depends on when light from each part arrives, which is another question, taken up in{' '}
          <Link href="/relativity/seeing-at-high-speed" className={LINK}>
            Seeing at High Speed
          </Link>
          .
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Events that are simultaneous in one frame are not simultaneous in another that moves along the line joining them.</li>
          <li>x′ = γ(x − vt), t′ = γ(t − vx/c²) is the only rule that keeps light at one speed and favours nobody.</li>
          <li>Everyone agrees on (cΔt)² − Δx². Time and distance are its two shadows.</li>
          <li>A moving rod is short because its ends must be marked at the same moment.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/spacetime-diagrams" className={LINK}>
            Spacetime Diagrams
          </Link>
          ,{' '}
          <Link href="/relativity/paradoxes" className={LINK}>
            Paradoxes
          </Link>{' '}
          and <ModuleLink href="/lie-groups">Lie Groups</ModuleLink> for boosts and rotations as one group.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
