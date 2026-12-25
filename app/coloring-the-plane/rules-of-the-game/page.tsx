import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { StandAtACorner } from '@/components/ColoringPlane/Rules/StandAtACorner';
import { TurnByRootTwo } from '@/components/ColoringPlane/Rules/TurnByRootTwo';
import { WhichPieces } from '@/components/ColoringPlane/Rules/WhichPieces';

export const metadata: Metadata = {
  title: 'Does the Axiom of Choice Matter? Measurable and Map Colorings | Coloring the Plane | MathAtlas',
  description: 'The number of colors the plane needs may depend on which sets count as a color. Corners on maps, an irrational turn, and Falconer’s theorem.',
};

export default function RulesOfTheGamePage() {
  return (
    <ColoringThePlanePageLayout slug="rules-of-the-game">
      <Opening title="Rules of the Game">
        The problem says “color every point” and does not say what a color may look like. It might be a set of neat tiles or a cloud of dust that nobody could draw. The rules you choose change what can be proved.
      </Opening>

      <Part
        title="On a Map, Corners Are Expensive"
        intro={<>Suppose the colors form regions with proper borders, like a map. Then somewhere three regions meet.</>}
        demo={<StandAtACorner />}
        minHeight={820}
      >
        <Fact kind="Theorem" name="Townsend, 1981">
          If the colors form a map, at least six are needed. At a corner of three colors, the whole unit circle around it must avoid all three. The circle cannot be done in two more colors either: at a border between two colors on the circle, the point one unit away along it needs a third.
        </Fact>
        <Prose>Douglas Woodall gave the first argument for this in 1973, with a gap that Stephen Townsend found and closed.</Prose>
      </Part>

      <Part
        title="A Circle Where Choice Matters"
        intro={<>Join every point of a circle to the point √2 turns further on. Can two colors keep all partners apart?</>}
        demo={<TurnByRootTwo />}
        minHeight={900}
      >
        <Drawer title="The example of Shelah and Soifer">
          <p>Take the real numbers, and join two of them when their difference is a fraction plus or minus √2. In 2003 Saharon Shelah and Alexander Soifer showed that with the axiom of choice this graph needs two colors. If instead every set of real numbers is measurable, which is also a consistent way to do mathematics, no finite or even countable number of colors is enough.</p>
          <p>So the number of colors of a simple graph on a line can depend on the axioms. They asked whether the same might be true of the plane. The 2026 manuscript, if it holds up, answers part of this: if arbitrary sets do it in some number of colors, so do measurable ones, provided a set of area zero may be left out.</p>
        </Drawer>
      </Part>

      <Part
        title="What May a Color Look Like?"
        intro={<>Choose what counts as a color and see which answers are left.</>}
        demo={<WhichPieces />}
        minHeight={820}
      >
        <Prose>Kenneth Falconer’s bound of five for measurable sets is from 1981. For arbitrary sets the same bound had to wait for de Grey. <ModuleLink href="/measure-theory/non-measurable-sets">Non-Measurable Sets</ModuleLink> shows what the difference is made of.</Prose>
      </Part>

      <Closing
        points={[
          <>On a map a corner rules out three colors at once, so six are needed at least.</>,
          <>Measurable colorings need at least five, which was known 37 years before the general case.</>,
          <>For some graphs, though not proved for the plane, the answer depends on the axiom of choice.</>,
        ]}
      >
        <ModuleLink href="/set-theory/axiom-of-choice">The Axiom of Choice</ModuleLink>, <ModuleLink href="/measure-theory/non-measurable-sets">Non-Measurable Sets</ModuleLink>, and <Link href="/coloring-the-plane/five-is-not-enough" className={LINK}>Is Five Enough?</Link> for the claim that links the two.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
