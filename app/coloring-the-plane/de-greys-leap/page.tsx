import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ColorTheHexagon } from '@/components/ColoringPlane/Leap/ColorTheHexagon';
import { HuntForATriple } from '@/components/ColoringPlane/Leap/HuntForATriple';
import { AroundTheTriple } from '@/components/ColoringPlane/Leap/AroundTheTriple';

export const metadata: Metadata = {
  title: 'De Grey’s Proof That Four Colors Are Not Enough | Coloring the Plane | MathAtlas',
  description: 'In 2018 Aubrey de Grey found a graph that needs five colors. Run both computer steps of his proof in your browser and see how they fit together.',
};

export default function DeGreysLeapPage() {
  return (
    <ColoringThePlanePageLayout slug="de-greys-leap">
      <Opening title="De Grey’s Leap">
        In April 2018 Aubrey de Grey, known for his work on ageing, posted a finite set of points that cannot be colored with four colors. The lower bound had not moved since 1950. The proof has two steps, and your browser can run both.
      </Opening>

      <Part
        title="Four Ways to Color a Hexagon"
        intro={<>Begin with a hexagon and its center. With four colors there are only four kinds of coloring, and two of them contain a triple: three alternate corners that match.</>}
        demo={<ColorTheHexagon />}
        minHeight={760}
      >
        <Prose>The plan is a trap. One graph will force a triple to appear somewhere. Another will show that a triple can never appear.</Prose>
      </Part>

      <Part
        title="Step One: a Triple Is Forced"
        intro={<>Pile up hexagons, turn a copy, and pile up again. For each graph the solver looks for a four-coloring in which no hexagon has a triple.</>}
        demo={<HuntForATriple />}
        minHeight={900}
      >
        <Prose>Nothing here is a recording. The solver runs on your device, and its answer for L is a complete search, not a sample.</Prose>
      </Part>

      <Part
        title="Step Two: a Triple Is Impossible"
        intro={<>M is a graph with 1,345 points around one hexagon. Fix the colors of that hexagon and ask the solver to finish the job.</>}
        demo={<AroundTheTriple />}
        minHeight={1000}
      >
        <Fact kind="Theorem" name="de Grey, 2018">
          Four colors are not enough for the plane. Suppose the plane had a four-coloring. Somewhere in it lies a copy of L, so some hexagon in that copy has a triple. Move M so that its middle hexagon sits on that one. Then M is four-colored around a triple, which is impossible.
        </Fact>
        <Drawer title="One graph instead of two">
          <p>Put a copy of M around each of the 52 hexagons of L. The result is a single graph with 20,425 points that cannot be four-colored. De Grey then looked for points that could be left out and got down to 1,581, the figure in the title of most reports.</p>
          <p>Asked about the 1,581 points directly, the small solver on this page gives up. The two steps are far easier than the whole, which is why he built the proof that way.</p>
          <p>According to Alexander Soifer, an earlier candidate of January 2018 turned out to have a four-coloring, hidden by a mistake in a program. The corrected graph came in April.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A graph with 121 points forces a triple in any four-coloring.</>,
          <>A graph with 1,345 points does not allow one.</>,
          <>Together they prove that the plane needs at least five colors.</>,
        ]}
      >
        <Link href="/coloring-the-plane/how-a-solver-proves-it" className={LINK}>How a Solver Proves It</Link>, <ModuleLink href="/computational-complexity/satisfiability">Satisfiability</ModuleLink> for the machinery, and <ModuleLink href="/four-color-theorem/computer-assisted-proof">Computer-Assisted Proof</ModuleLink> for an earlier proof that needed a machine.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
