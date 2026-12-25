import React from 'react';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { BoundsThroughTime } from '@/components/ColoringPlane/Asked/BoundsThroughTime';
import { WhoGotTheCredit } from '@/components/ColoringPlane/Asked/WhoGotTheCredit';

export const metadata: Metadata = {
  title: 'Who Asked? The History of the Hadwiger–Nelson Problem | Coloring the Plane | MathAtlas',
  description: 'Edward Nelson asked in 1950 how many colors the plane needs. How the bounds moved until 2026, and why others got the credit for decades.',
};

export default function WhoAskedPage() {
  return (
    <ColoringThePlanePageLayout slug="who-asked">
      <Opening title="Who Asked?">
        The problem is named after Hugo Hadwiger and Edward Nelson. One of them said it was not his. For thirty years most people who wrote about it named someone else altogether.
      </Opening>

      <Part
        title="The Bounds Through Time"
        intro={<>Each colored line is a possible answer. A line stops when that number of colors is ruled out.</>}
        demo={<BoundsThroughTime />}
        minHeight={820}
      >
        <Prose>In the autumn of 1950 Edward Nelson, aged 18, was a student at the University of Chicago and was thinking about the four color problem. He asked how many colors the plane would need if points one unit apart had to differ, and showed that three are too few. He told John Isbell, who was 20, and Isbell came back with seven. Between them they had both bounds, and neither wrote it up.</Prose>
        <Prose>Those bounds, four and seven, stood for 68 years.</Prose>
      </Part>

      <Part
        title="Whom Did They Credit?"
        intro={<>Each row is a publication, and each dot is a name it gave for the origin of the problem. Press a row to see what it said.</>}
        demo={<WhoGotTheCredit />}
        minHeight={1000}
      >
        <Drawer title="How the story was untangled">
          <p>In June 1991 Alexander Soifer wrote to Paul Erdős to ask whether the problem was his. Erdős said it was not. Soifer went on to ask everyone he could reach, and Nelson and Isbell, writing separately, each gave the credit to the other. Nelson wrote that he had proved nothing about the problem. Isbell answered that this could only be a failure of memory, and that Nelson had shown him the lower bound himself.</p>
          <p>Hadwiger had printed the right names in 1961, on information from Victor Klee. Soifer’s chapter on the search is in The Mathematical Coloring Book (2009), and Erdős and Ronald Graham both accepted its conclusion.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Edward Nelson asked the question in 1950, and John Isbell found the seven-color answer.</>,
          <>Martin Gardner was the first to print it, in October 1960.</>,
          <>The lower bound moved from four to five in 2018. Six rests on a Lean proof of 2026 that is not yet refereed.</>,
        ]}
      >
        <ModuleLink href="/four-color-theorem">Four Color Theorem</ModuleLink> for the problem Nelson started from, and <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for other questions about what coloring cannot avoid.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
