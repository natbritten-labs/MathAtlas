import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SizeTheHexagons } from '@/components/ColoringPlane/Seven/SizeTheHexagons';
import { CountTheColors } from '@/components/ColoringPlane/Seven/CountTheColors';
import { ShareTheCorners } from '@/components/ColoringPlane/Seven/ShareTheCorners';

export const metadata: Metadata = {
  title: 'Why Seven Colors Are Enough: Isbell’s Hexagons | Coloring the Plane | MathAtlas',
  description: 'Size a honeycomb in seven colors so that no two matching points are one unit apart, see where six colors fail, and settle who owns the corners.',
};

export default function SevenIsEnoughPage() {
  return (
    <ColoringThePlanePageLayout slug="seven-is-enough">
      <Opening title="Seven Is Enough">
        To show that a number of colors is enough you need a painting that works. A honeycomb of hexagons does it with seven, and John Isbell found that in 1950, the same autumn the question was asked.
      </Opening>

      <Part
        title="Fit One Unit Into the Gap"
        intro={<>Each color covers hexagons that are spread out evenly. Inside one hexagon all distances are short. From one hexagon to the next of its color they are long. The trick is to have 1 fall in between.</>}
        demo={<SizeTheHexagons />}
        minHeight={820}
      >
        <Fact kind="Theorem" name="Isbell, 1950">
          Seven colors are enough. Take regular hexagons with longest diagonal <em>d</em>, colored so that every color is the same pattern and each hexagon and its six neighbors use all seven. Two points of one hexagon are at most <em>d</em> apart, and two points of different hexagons of one color are at least (√7/2) <em>d</em> apart. Any <em>d</em> with 2/√7 &lt; <em>d</em> &lt; 1 therefore works.
        </Fact>
      </Part>

      <Part
        title="Could Fewer Colors Do?"
        intro={<>With fewer colors, tiles of one color sit closer together. Choose a number of colors and see whether the gap is still wider than a tile.</>}
        demo={<CountTheColors />}
        minHeight={820}
      >
        <Prose>This recipe stops at seven for all three kinds of tile. That does not mean the plane needs seven. A cleverer pattern, or one with no pattern at all, might get by with six, and nobody has found one or ruled it out. <Link href="/coloring-the-plane/where-it-stands" className={LINK}>Where It Stands</Link> has the current state.</Prose>
      </Part>

      <Part
        title="Who Owns the Corners?"
        intro={<>A painting gives each point one color, so every border point has to belong to one tile. When the hexagons are exactly one unit across, that matters.</>}
        demo={<ShareTheCorners />}
        minHeight={820}
      >
        <Drawer title="A color for every single point">
          <p>For sizes strictly between 2/√7 and 1 the borders can go to either side, because points of one color are never even close to one unit apart. Only at the two extreme sizes do you have to be careful.</p>
          <p>Being careful is part of the rule. The problem asks about every point, and a proof that ignores the borders has colored almost all of the plane, which is a different and easier problem. <Link href="/coloring-the-plane/near-misses" className={LINK}>Near Misses</Link> shows how much of the plane four colors can cover if some points may stay bare.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>An upper bound needs a painting, and one is enough.</>,
          <>Hexagons with a diagonal from 2/√7 to 1 work in seven colors.</>,
          <>The same recipe fails with six. That says nothing about other paintings.</>,
        ]}
      >
        <Link href="/coloring-the-plane/lines-strips-and-circles" className={LINK}>Lines, Strips and Circles</Link> for places that need fewer colors, and <ModuleLink href="/aperiodic">Aperiodic Tilings</ModuleLink> for what tiles can do without repeating.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
