import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { OneOddColor } from '@/components/ColoringPlane/Near/OneOddColor';
import { AlmostFour } from '@/components/ColoringPlane/Near/AlmostFour';
import { HuntOddDistances } from '@/components/ColoringPlane/Near/HuntOddDistances';

export const metadata: Metadata = {
  title: 'Near Misses: Six Colors and One Odd Rule | Coloring the Plane | MathAtlas',
  description: 'Six colors are enough if one of them avoids a different distance. Four colors can cover 91.7% of the plane. And no finite painting avoids all odd distances.',
};

export default function NearMissesPage() {
  return (
    <ColoringThePlanePageLayout slug="near-misses">
      <Opening title="Near Misses">
        Nobody has a six-coloring of the plane. You can come remarkably close, by bending the rule for one color or by leaving a few points bare.
      </Opening>

      <Part
        title="One Color Plays by Another Rule"
        intro={<>Five colors avoid distance 1. The sixth is allowed to avoid a different distance instead. Alexander Soifer found this painting in 1991.</>}
        demo={<OneOddColor />}
        minHeight={860}
      >
        <Fact kind="Theorem" name="Soifer, 1991">
          The plane can be covered by six colors, five with no two points at distance 1 and the sixth with no two points at distance 1/√5.
        </Fact>
        <Drawer title="The polychromatic number">
          <p>Give every color its own forbidden distance, any you like. The smallest number of colors for which this can be done is the polychromatic number of the plane. It is at least four, which Dmitry Raiskii showed in 1970, and at most six, by a painting of Sergei Stechkin in the same paper.</p>
          <p>Soifer and Ilya Hoffman found a whole family of paintings like the one above, for every distance of the odd color from √2 − 1 to 1/√5. In 2024 a team that used neural networks to search for patterns widened the range, to every distance from 0.354 to 0.657.</p>
        </Drawer>
      </Part>

      <Part
        title="Four Colors and a Few Bare Patches"
        intro={<>Four copies of Croft’s pattern fit side by side and cover 91.7% of the plane. Throw a small graph on it.</>}
        demo={<AlmostFour />}
        minHeight={900}
      >
        <Prose>Larger parts of the plane can be covered with more colors. Jaan Parts gave tilings in 2020 that cover more than 95.99% with five and more than 99.985% with six. So any graph that needs seven colors has at least 6,993 points.</Prose>
      </Part>

      <Part
        title="Forbid All the Odd Distances"
        intro={<>One distance is hard enough. Now suppose points 1, 3, 5, 7 or any odd number of units apart may not match.</>}
        demo={<HuntOddDistances />}
        minHeight={960}
      >
        <Fact kind="Theorem" name="Davies, 2024">
          Color the plane with any finite number of colors. Then some two points of the same color are at an odd whole-number distance from each other.
        </Fact>
        <Prose>Moshe Rosenfeld had asked about this in 1994. If each color has to be a measurable set the answer was known much earlier. James Davies’s proof covers every coloring.</Prose>
      </Part>

      <Closing
        points={[
          <>Six colors are enough if one of them avoids distance 1/√5 instead of 1.</>,
          <>Four colors can cover 91.7% of the plane, so every graph with up to 12 points can be four-colored.</>,
          <>No finite number of colors avoids all odd distances.</>,
        ]}
      >
        <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for patterns that no coloring avoids, and <Link href="/coloring-the-plane/how-much-one-color-can-cover" className={LINK}>How Much One Color Can Cover</Link>.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
