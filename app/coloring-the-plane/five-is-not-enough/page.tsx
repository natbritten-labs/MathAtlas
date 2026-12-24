import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { FollowTheArgument } from '@/components/ColoringPlane/FiveFail/FollowTheArgument';
import { SixPalettes } from '@/components/ColoringPlane/FiveFail/SixPalettes';
import { HideTheSpindle } from '@/components/ColoringPlane/FiveFail/HideTheSpindle';

export const metadata: Metadata = {
  title: 'Are Five Colors Enough? The 2026 Lean Proof | Coloring the Plane | MathAtlas',
  description: 'OpenAI released a Lean proof in October 2026 that five colors are not enough for the plane. What it argues, two steps you can check, and its status.',
};

export default function IsFiveEnoughPage() {
  return (
    <ColoringThePlanePageLayout slug="five-is-not-enough">
      <Opening title="Is Five Enough?">
        On 6 October 2026 OpenAI released a manuscript, “The Euclidean plane is not five-colorable”, with a proof written in Lean. MathVet, an independent reviewer run by Tejpal Virk, re-ran it and judged that it proves the full statement. It has not been refereed.
      </Opening>

      <Part
        title="The Shape of the Argument"
        intro={<>Unlike de Grey’s, this proof does not hand you a graph. It starts from any five-coloring and tames it until it falls apart.</>}
        demo={<FollowTheArgument />}
        minHeight={820}
      >
        <Fact kind="Claim" name="OpenAI, 2026">
          The plane cannot be colored with five colors. <em>Lean proof, re-checked independently by MathVet, not yet refereed (as of 24 December 2026).</em>
        </Fact>
        <Prose>If five colors are not enough, the theorem of de Bruijn and Erdős promises a finite graph that needs six. The proof does not produce one, and no graph of a size anyone could draw is known.</Prose>
      </Part>

      <Part
        title="A Ring of Five"
        intro={<>Suppose the borders of five colors come together in a ring. In each of six directions around the center only a pair of colors can be seen, and the pairs have to fit.</>}
        demo={<SixPalettes />}
        minHeight={900}
      >
        <Drawer title="Why no word fits">
          <p>Number the pairs 0 to 4, where pair <em>i</em> holds colors <em>i</em> and <em>i</em> + 2, counted round five. Two pairs share nothing exactly when their numbers differ by 1. So walking round the six directions, the number goes up or down by one each time.</p>
          <p>Opposite directions are three steps apart. They must share a color, so their numbers differ by 0 or 2, counted round five. Three steps of one can only manage that if all three go the same way. This holds for every three steps in a row, so all six go the same way. But then the walk does not come home: six is not a multiple of five.</p>
        </Drawer>
      </Part>

      <Part
        title="A Ring of Three"
        intro={<>Now three colors meet in a ring, and the two others have to share the unit circle around the center in six equal arcs. That leaves a region that both of them are shut out of.</>}
        demo={<HideTheSpindle />}
        minHeight={1000}
      >
        <Prose>Every point in the region is one unit from two spots on the circle, one in each outside color, so it can have neither. The ring of four colors is ruled out by a parity argument that we do not show.</Prose>
        <Drawer title="What was checked, and what was not">
          <p>Lean confirmed that every step follows from the axioms, for the statement that no function from the plane to five colors gives different values to all pairs at distance one. MathVet re-ran that check and compared the statement with the claim. Its report says that the comparison was made by AI agents and that there is no second human reader yet. Carlos Toledo has separately run the finished proof through a second checking program. None of this is the same as review by a specialist, who would also read the manuscript.</p>
          <p>The two demos here check small finite steps only. The hard part, passing from wild colorings to measurable ones, is not something a page can test.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>OpenAI’s claim is that five colors are not enough. The Lean proof has been re-checked independently and is not yet refereed.</>,
          <>The proof rules out rings of three, four and five colors around a point, and shows no finite graph.</>,
          <>If it holds up, the plane needs six or seven colors. The refereed bound is five.</>,
        ]}
      >
        <Link href="/coloring-the-plane/where-it-stands" className={LINK}>Where It Stands</Link> for the dated status, <Link href="/coloring-the-plane/rules-of-the-game" className={LINK}>Rules of the Game</Link>, and <ModuleLink href="/proof-techniques/proofs-and-computers">Proofs and Computers</ModuleLink> for what a proof checker does.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
