import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { UnitStick } from '@/components/ColoringPlane/Rule/UnitStick';
import { RollTheCircle } from '@/components/ColoringPlane/Rule/RollTheCircle';
import { PaintYourOwn } from '@/components/ColoringPlane/Rule/PaintYourOwn';

export const metadata: Metadata = {
  title: 'The Hadwiger–Nelson Problem: One Rule for Coloring the Plane | Coloring the Plane | MathAtlas',
  description: 'Paint every point of the plane so that no two points one unit apart match. Test paintings with a unit stick and a rolling circle, and build your own.',
};

export default function OneRulePage() {
  return (
    <ColoringThePlanePageLayout slug="one-rule">
      <Opening title="One Rule">
        Paint every point of a flat plane. There is one rule: two points exactly one unit apart may never have the same color. How many colors do you need? The question is known as the Hadwiger–Nelson problem, and nobody has finished answering it.
      </Opening>

      <Part
        title="The Stick"
        intro={<>The white stick is one unit long. Drag it, turn it, or move it with the sliders. If its two ends ever land on the same color, the painting has failed.</>}
        demo={<UnitStick />}
        minHeight={820}
      >
        <Fact kind="Definition">
          The <strong>chromatic number of the plane</strong>, written <span className="whitespace-nowrap not-italic">χ(ℝ<sup>2</sup>)</span>, is the smallest number of colors that can be given to all the points of the plane so that any two points at distance exactly 1 have different colors.
        </Fact>
        <Prose>Only the distance 1 matters. Points nearer than that may match, and so may points further away, which is why a patch of one color is allowed as long as it is small enough.</Prose>
      </Part>

      <Part
        title="The Circle"
        intro={<>Put a point down. Every point one unit away from it lies on a circle, and that whole circle has to do without its color.</>}
        demo={<RollTheCircle />}
        minHeight={820}
      >
        <Drawer title="Isn’t this the four color theorem?">
          <p>No, though the two are easily mixed up. The <ModuleLink href="/four-color-theorem">four color theorem</ModuleLink> is about maps: countries that share a border must differ, and four colors are always enough. A border is crossed in no distance at all. Here nothing is said about neighbors that touch. The rule reaches out one full unit, and it links every point to a whole circle of others.</p>
          <p>The graphs differ too. A map gives a graph that can be drawn without crossings. Join all points of the plane that are one unit apart and the lines cross everywhere, so the four color theorem says nothing about them. Four colors have in fact been shown not to be enough here, which is the subject of <Link href="/coloring-the-plane/de-greys-leap" className={LINK}>De Grey’s Leap</Link>.</p>
        </Drawer>
      </Part>

      <Part
        title="Your Own Painting"
        intro={<>Paint tiles. The patch inside the dashed frame repeats forever, and the page looks for two points of one color exactly one unit apart.</>}
        demo={<PaintYourOwn />}
        minHeight={1080}
      >
        <Prose>A point on a border belongs to just one tile. When the only trouble is on the borders, the page says so instead of calling the painting good or bad. <Link href="/coloring-the-plane/seven-is-enough" className={LINK}>Seven Is Enough</Link> shows how such points are shared out.</Prose>
      </Part>

      <Closing
        points={[
          <>The rule concerns one distance only: exactly 1.</>,
          <>Each point bans its own color from the whole unit circle around it.</>,
          <>A repeating patch with no clash colors the whole plane.</>,
        ]}
      >
        <ModuleLink href="/four-color-theorem">Four Color Theorem</ModuleLink> for the problem about maps, and <ModuleLink href="/aperiodic">Aperiodic Tilings</ModuleLink> for tilings that never repeat.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
