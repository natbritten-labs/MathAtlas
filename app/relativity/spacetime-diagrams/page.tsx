import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { WorldlineComposer } from '@/components/Relativity/Diagrams/WorldlineComposer';
import { LightConeExplorer } from '@/components/Relativity/Diagrams/LightConeExplorer';
import { PenroseDiagramFlat } from '@/components/Relativity/Diagrams/PenroseDiagramFlat';

export const metadata: Metadata = {
  title: 'Spacetime Diagrams | Relativity | MathAtlas',
  description:
    'Draw world lines freehand and compare the clocks along them, tilt the plane of now in a three-dimensional light cone, and squeeze all of space and time into one diamond.',
};

export default function SpacetimeDiagramsPage() {
  return (
    <RelativityPageLayout slug="spacetime-diagrams">
      <PageHeader title="Spacetime Diagrams" theme="amber">
        <p>
          Put space across the page and time up it, and a whole life becomes a line. Standing still is a vertical line, walking is a slight lean, and light runs at 45°. Most puzzles of relativity turn into questions about lengths and angles.
        </p>
      </PageHeader>

      <DemoSection title="Draw a Life" try="Draw a third line that leaves one of these and comes back to it. Then switch to dragging, and look from another frame." demo={<WorldlineComposer />} minHeight={1000}>
        <Prose>
          The dots along a line are ticks of a clock carried along it. The more a line leans, the farther apart its ticks lie on the page, so of two people who part and meet again, the one who moved about has aged less.
        </Prose>
        <Formula>
          dτ = √(dt² − dx²/c²) = dt · √(1 − v²/c²)
        </Formula>
        <Prose>
          Adding up dτ along a line gives its <strong className="text-foreground">proper time</strong>, the reading of the clock that went that way. It is the length of the line, in a geometry whose Pythagoras has a minus sign. Changing frame moves
          every dot and leaves every total alone, exactly as turning a map leaves the length of a road alone.
        </Prose>
      </DemoSection>

      <DemoSection title="What Can Affect What" try="Drag the ring on the velocity disc and watch which events change colour. Drag the picture to walk round it." demo={<LightConeExplorer />} minHeight={1000}>
        <TheoremProof
          kind="Theorem"
          name="Order in time"
          accent="amber"
          statement={<>If light, or anything slower, can get from event A to event B, then every observer finds A before B. If not, some observers find A first, some B, and one group finds them simultaneous.</>}
        >
          <p>
            Let B come t after A and a distance x away, with c = 1. Someone moving at v along that direction finds a time t′ = γ(t − vx) between them. If t ≥ |x| and t &gt; 0, then t − vx &gt; 0 for every |v| &lt; 1. If t &lt; |x|, the speed v = t/x is
            allowed and gives t′ = 0; a little faster or slower gives either sign.
          </p>
        </TheoremProof>
        <Prose>
          Relativity therefore keeps cause and effect while giving up a universal now. The events outside your light cone are neither past nor future for you; asking what is happening “right now” in another galaxy has no answer until you say who is
          asking.
        </Prose>
      </DemoSection>

      <DemoSection title="Infinity on a Page" try="Drag P across the red edge. Then choose “Draw one yourself” and draw a traveller in either picture." demo={<PenroseDiagramFlat />} minHeight={950}>
        <Prose>
          Light only cares about 45°. So squeeze t − x and t + x separately, each by an arctangent, and the endless plane shrinks into a diamond on which light still runs at 45°. Distances and times are badly distorted; what can reach what is drawn
          perfectly. Roger Penrose began using such maps in the early 1960s.
        </Prose>
        <Prose>
          They show their worth when gravity takes part. In <ModuleLink href="/black-holes">Black Holes</ModuleLink> the same kind of diagram shows at a glance why nothing gets out.
        </Prose>
        <DeepDive title="Why this traveller has a horizon" accentColor="amber">
          <p>
            A rocket that always feels the same push follows the hyperbola x² − t² = 1/a². It approaches the line t = x and never meets it, so a flash sent after that line is always just behind. Its crew could say there is a region from which no news
            can come, bounded by a surface at the distance 1/a behind them.
          </p>
          <p>
            With a push of one gravity that distance is about one light-year.{' '}
            <Link href="/relativity/rotating-frames-and-acceleration" className={LINK}>
              Acceleration and Rotation
            </Link>{' '}
            shows what the crew would measure.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A clock measures the length of its own world line, τ = ∫ √(dt² − dx²/c²). Everybody agrees on it.</li>
          <li>Between two meetings, the straightest world line is the longest in time.</li>
          <li>Order in time is only fixed for events that light could connect.</li>
          <li>A Penrose diagram keeps light at 45° and brings infinity onto the page.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/time-and-the-twins" className={LINK}>
            Time and the Twins
          </Link>
          ,{' '}
          <Link href="/relativity/paradoxes" className={LINK}>
            Paradoxes
          </Link>{' '}
          and <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for the lengths of curves.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
