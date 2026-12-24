import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ColorTheLine } from '@/components/ColoringPlane/Strips/ColorTheLine';
import { RaiseTheStrip } from '@/components/ColoringPlane/Strips/RaiseTheStrip';
import { WalkTheCircle } from '@/components/ColoringPlane/Strips/WalkTheCircle';

export const metadata: Metadata = {
  title: 'Coloring Lines, Strips and Circles | Coloring the Plane | MathAtlas',
  description: 'A line needs two colors, a strip of any height needs three, and a circle depends on whether a unit walk comes home in an odd number of steps.',
};

export default function LinesStripsAndCirclesPage() {
  return (
    <ColoringThePlanePageLayout slug="lines-strips-and-circles">
      <Opening title="Lines, Strips and Circles">
        The whole plane is hard. Thin parts of it are easier, and for the thinnest the exact answers are known. They also show what goes wrong as a set gets fatter.
      </Opening>

      <Part
        title="A Line"
        intro={<>Paint a line in two colors, in pieces of equal length. Below it is the same line moved by one unit. Where the two agree, the painting fails.</>}
        demo={<ColorTheLine />}
        minHeight={820}
      >
        <Fact kind="Theorem">
          A line needs exactly two colors. Give a number <em>x</em> color 1 if the whole part of <em>x</em> is even and color 2 if it is odd. Adding 1 changes the whole part by exactly one, so the color always changes.
        </Fact>
      </Part>

      <Part
        title="A Strip"
        intro={<>Give the line a little height. A single extra color is needed at once, however thin the strip is.</>}
        demo={<RaiseTheStrip />}
        minHeight={820}
      >
        <Drawer title="An odd loop in a thin strip">
          <p>Take <em>m</em> steps along the bottom edge, with <em>m</em> odd. Come back in <em>m</em> + 1 steps that zigzag between the bottom and a height <em>h</em>. Each of those covers <em>m</em>/(<em>m</em> + 1) of a unit sideways, so <em>h</em> is √(2<em>m</em> + 1)/(<em>m</em> + 1). As <em>m</em> grows that height shrinks to nothing, so every strip with some height has such a loop.</p>
          <p>The loop has 2<em>m</em> + 1 steps, an odd number. Two colors that alternate cannot come out right at the end.</p>
        </Drawer>
      </Part>

      <Part
        title="A Circle"
        intro={<>On a circle, a step of one unit is always the same turn. What counts is how many steps bring you back to the start.</>}
        demo={<WalkTheCircle />}
        minHeight={820}
      >
        <Prose>If the walk never comes home, there is no loop, and two colors can alternate along it forever. Yet painting such a circle in two colors takes the axiom of choice, as <Link href="/coloring-the-plane/rules-of-the-game" className={LINK}>Rules of the Game</Link> explains.</Prose>
      </Part>

      <Closing
        points={[
          <>A line needs two colors.</>,
          <>A strip of any positive height needs at least three, and three are enough up to height √3/2.</>,
          <>A circle whose unit walk closes after an odd number of steps needs three.</>,
        ]}
      >
        <Link href="/coloring-the-plane/other-spaces" className={LINK}>Other Spaces</Link> for spheres, rational points and higher dimensions, and <ModuleLink href="/graph-theory/coloring">Graph Coloring</ModuleLink> for odd cycles.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
