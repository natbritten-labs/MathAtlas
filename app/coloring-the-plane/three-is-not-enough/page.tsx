import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SwingTheDiamond } from '@/components/ColoringPlane/Three/SwingTheDiamond';
import { ColorTheSpindle } from '@/components/ColoringPlane/Three/ColorTheSpindle';
import { TurnTheTriangle } from '@/components/ColoringPlane/Three/TurnTheTriangle';

export const metadata: Metadata = {
  title: 'Why Three Colors Are Not Enough: the Moser Spindle | Coloring the Plane | MathAtlas',
  description: 'Swing two diamonds into the Moser spindle, color it by hand, and turn a triangle inside a hexagon to get Golomb’s graph. Each proves that three colors fail.',
};

export default function ThreeIsNotEnoughPage() {
  return (
    <ColoringThePlanePageLayout slug="three-is-not-enough">
      <Opening title="Three Is Not Enough">
        Two colors fail at once: a triangle with sides of one unit has three corners, and they must all differ. Three colors take a little more work, and seven points.
      </Opening>

      <Part
        title="Two Diamonds"
        intro={<>Glue two unit triangles together and you have a diamond. Now hinge two diamonds at one tip, and open them.</>}
        demo={<SwingTheDiamond />}
        minHeight={820}
      >
        <Fact kind="Theorem" name="Nelson, 1950">
          Three colors are not enough for the plane. In a three-coloring both far tips of a unit diamond have the same color, so any two points √3 apart match. Take two points that are both √3 from a third and 1 from each other: they match the third point, so they match each other, and the rule is broken.
        </Fact>
        <Prose>The two diamonds have to open by 2 arcsin(1/√12), about 33.56 degrees. William and Leo Moser published the resulting seven points in 1961, and the figure is called the Moser spindle.</Prose>
      </Part>

      <Part
        title="Try It Yourself"
        intro={<>Here is the spindle again, drawn on its side. Choose a paint and press the points.</>}
        demo={<ColorTheSpindle />}
        minHeight={820}
      >
        <Drawer title="How does the page know there is no way?">
          <p>It tries everything. Points are colored one at a time. A point may take any color its neighbors have not used, and a color that has not appeared yet is only tried once, because all fresh colors are alike. For seven points that is a few dozen placements. A second program, the clause-learning solver used for the larger graphs, gives the same answer.</p>
          <p>For larger graphs trying everything soon becomes hopeless, and <Link href="/coloring-the-plane/how-a-solver-proves-it" className={LINK}>How a Solver Proves It</Link> shows what replaces it.</p>
        </Drawer>
      </Part>

      <Part
        title="A Triangle in a Hexagon"
        intro={<>Solomon Golomb found another small graph that needs four colors. It has ten points: a hexagon, its center, and a triangle inside.</>}
        demo={<TurnTheTriangle />}
        minHeight={820}
      >
        <Prose>One graph is enough for the proof, so why look for others? Each one fails for a different reason, and the search for graphs that need five colors began by collecting shapes that force something.</Prose>
      </Part>

      <Closing
        points={[
          <>A unit triangle needs three colors, and the Moser spindle needs four.</>,
          <>With three colors, points √3 apart are forced to match.</>,
          <>A finite graph that cannot be colored is a proof about the whole plane.</>,
        ]}
      >
        <ModuleLink href="/frontier-geometry/unit-distances">Unit Distances</ModuleLink> for how many unit distances a set of points can have, and <ModuleLink href="/graph-theory/coloring">Graph Coloring</ModuleLink> for coloring graphs in general.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
