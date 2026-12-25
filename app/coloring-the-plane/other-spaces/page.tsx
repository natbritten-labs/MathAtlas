import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WalkOnFractions } from '@/components/ColoringPlane/Spaces/WalkOnFractions';
import { PaintASphere } from '@/components/ColoringPlane/Spaces/PaintASphere';
import { MoreDimensions } from '@/components/ColoringPlane/Spaces/MoreDimensions';

export const metadata: Metadata = {
  title: 'Coloring Rational Points, Spheres and Higher Dimensions | Coloring the Plane | MathAtlas',
  description: 'Rational points need two colors, one sphere needs exactly four, and space needs between six and fifteen. The same rule in other places.',
};

export default function OtherSpacesPage() {
  return (
    <ColoringThePlanePageLayout slug="other-spaces">
      <Opening title="Other Spaces">
        The rule makes sense wherever there are distances. In some places the answer is easy and exact, in others it is even less certain than in the plane.
      </Opening>

      <Part
        title="Points With Rational Coordinates"
        intro={<>Keep only the points whose two coordinates are fractions. There are still plenty of unit steps, one for every right triangle with whole sides.</>}
        demo={<WalkOnFractions />}
        minHeight={900}
      >
        <Fact kind="Theorem" name="Woodall, 1973">
          The points of the plane with rational coordinates need exactly two colors.
        </Fact>
        <Drawer title="Why the color always flips">
          <p>Write a rational unit step as <em>a</em>/<em>c</em> and <em>b</em>/<em>c</em> in lowest terms, so <em>a</em><sup>2</sup> + <em>b</em><sup>2</sup> = <em>c</em><sup>2</sup>. Squares leave 0 or 1 on division by four, so <em>c</em> must be odd, and just one of <em>a</em> and <em>b</em> is odd.</p>
          <p>Starting from 0, 0 every point you can reach has odd bottoms, and the two tops added together change parity at each step. Color by that parity. Points that cannot be reached from 0, 0 have a bottom divisible by two, and each such family is colored in the same way from a point of its own.</p>
        </Drawer>
      </Part>

      <Part
        title="A Sphere in Four Colors"
        intro={<>Measure distance straight through the ball. On a sphere of radius 1/√2, points one unit apart are a quarter turn apart.</>}
        demo={<PaintASphere />}
        minHeight={960}
      >
        <Prose>Every sphere of radius above one half needs at least four colors. Gustavus Simmons conjectured it in 1976, and Danila Cherkashin and Vsevolod Voronov proved it in 2022. A sphere with radius exactly one half has a single unit distance at each point, to the point opposite, and needs two. For a radius above 12.44, Tomas Sirgedas gave a coloring with seven (preprint, 2021).</Prose>
      </Part>

      <Part
        title="Up Through the Dimensions"
        intro={<>In three dimensions four points can be one unit apart from each other, in four dimensions five, and so on. The number of colors grows much faster than that.</>}
        demo={<MoreDimensions />}
        minHeight={860}
      >
        <Prose>In space, fifteen colors are enough and six are needed for certain. In high dimensions the number of colors is known to grow exponentially, a theorem of Peter Frankl and Richard Wilson from 1981.</Prose>
      </Part>

      <Closing
        points={[
          <>Points with rational coordinates need two colors.</>,
          <>The sphere of radius 1/√2 needs exactly four.</>,
          <>Space needs between 6 and 15. The higher bounds of late 2026 are not yet refereed.</>,
        ]}
      >
        <ModuleLink href="/number-theory">Number Theory</ModuleLink> for whole-number right triangles, <ModuleLink href="/sphere-packing">Sphere Packing</ModuleLink> for other questions that change with the dimension, and <Link href="/coloring-the-plane/lines-strips-and-circles" className={LINK}>Lines, Strips and Circles</Link>.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
