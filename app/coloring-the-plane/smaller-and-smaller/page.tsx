import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RecordRace } from '@/components/ColoringPlane/Shrink/RecordRace';
import { GrowTheHeptagrams } from '@/components/ColoringPlane/Shrink/GrowTheHeptagrams';
import { TrimTheGraph } from '@/components/ColoringPlane/Shrink/TrimTheGraph';

export const metadata: Metadata = {
  title: 'Smaller and Smaller: the Race for the Smallest Graph | Coloring the Plane | MathAtlas',
  description: 'From de Grey’s 1,581 points to 509 in 2020, 449 and 440 in November 2026: how people shrink graphs that need five colors.',
};

export default function SmallerAndSmallerPage() {
  return (
    <ColoringThePlanePageLayout slug="smaller-and-smaller">
      <Opening title="Smaller and Smaller">
        Once there was one graph that needs five colors, the hunt was on for a small one. A graph with fewer points is easier to check, and somebody might understand it.
      </Opening>

      <Part
        title="The Record"
        intro={<>Each dot is a graph that needs five colors, the smallest known at the time.</>}
        demo={<RecordRace />}
        minHeight={820}
      >
        <Prose>Much of the early work was done in the open, in an online project called Polymath16. Marijn Heule brought SAT solvers to it. Jaan Parts, working from Kazan, held the record for more than six years.</Prose>
      </Part>

      <Part
        title="Start From Two Stars"
        intro={<>The newest graphs begin with a different shape, built on sevenfold symmetry. Watch it grow by its own rule.</>}
        demo={<GrowTheHeptagrams />}
        minHeight={900}
      >
        <Drawer title="Why look away from the spindle?">
          <p>Every earlier record holder was packed with Moser spindles, and people wondered whether they were essential. They are not. Vsevolod Voronov and colleagues had a graph without any in 2021, with 64,513 points, and others got that down to a few hundred, but none of those was a record. The new graphs are. These points have coordinates in a number system built from the forty-second roots of unity, and no spindle can be drawn in it.</p>
          <p>Heule and Przybocki published the rule for growing the graph and a certificate for the final one. The certificate is what others check. Finding it took a leading solver more than two hours, against a few seconds for the 509-point graph.</p>
        </Drawer>
      </Part>

      <Part
        title="Trim It Yourself"
        intro={<>These points need four colors, and most of them are not needed for that. Throw some away.</>}
        demo={<TrimTheGraph />}
        minHeight={900}
      >
        <Fact kind="Definition">
          A graph is <strong>critical</strong> if removing any single point lowers the number of colors it needs. Every graph has a critical piece, and different orders of trimming can end in critical pieces of different sizes.
        </Fact>
        <Prose>How low can it go? Every set of up to 24 points in the plane can be five-colored, and every set of up to 12 can be four-colored. So a graph that needs five has at least 13 points. The space between 13 and 440 is wide open.</Prose>
      </Part>

      <Closing
        points={[
          <>The record fell from 1,581 points to 510 in sixteen months, and then hardly moved until 2026.</>,
          <>In November 2026 it fell to 449 and then 440. Those are not yet refereed.</>,
          <>Trimming ends at a critical graph, which need not be the smallest one.</>,
        ]}
      >
        <Link href="/coloring-the-plane/how-a-solver-proves-it" className={LINK}>How a Solver Proves It</Link>, <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink>.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
