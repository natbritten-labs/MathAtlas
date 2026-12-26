import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TakeAVote } from '@/components/CellularAutomata/Rows/TakeAVote';
import { ThreeColours } from '@/components/CellularAutomata/Rows/ThreeColours';

export const metadata: Metadata = {
  title: 'One-Dimensional Automata: Three Colours and a Vote | Cellular Automata | MathAtlas',
  description: 'Browse all 2,187 totalistic rules with three colours, and see how well a row of cells can find the majority when no cell can count it.',
};

export default function OneRowPage() {
  return (
    <CellularAutomataPageLayout slug="one-row-at-a-time">
      <Opening title="One Row at a Time">
        Take away one dimension and the grid becomes a single row of cells. Write each new row under the last, and the whole history of the automaton turns into a picture you can take in at a glance.
      </Opening>

      <Part title="Three Colours" intro={<>A rule is seven answers, one for each possible sum. Change an answer, or pull the slider through all the rules.</>} demo={<ThreeColours />} minHeight={1150}>
        <Prose>With two colours and the nearest neighbours there are only 256 rules. All of them are on one page in <ModuleLink href="/theory-of-computation/tiny-universal-systems">Tiny Universal Systems</ModuleLink>, together with rule 110, which can compute anything.</Prose>
      </Part>

      <Part title="A Vote Nobody Can Count" intro={<>Every cell sees only a few neighbours. Can they still agree on the colour that most of them have?</>} demo={<TakeAVote />} minHeight={1300}>
        <Fact kind="Theorem" name="Land and Belew, 1995">
          No rule with two colours and a fixed reach finds the majority correctly for every starting row on rings of every length.
        </Fact>
        <Drawer title="How the 1978 rule spreads the news">
          <p>Where a dark stretch meets an amber one, the border either stands still as a chequered band or moves. Dark stretches and amber stretches eat into each other at the same speed, so that the smaller one disappears first.</p>
          <p>That settles the vote stretch by stretch, a little like a knockout tournament. A tournament can be unlucky, and so can this. Near an even split it is right in roughly four cases out of five.</p>
          <p>Its inventors had another goal: a row of cells that keeps a memory although some of its cells make mistakes at random.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>In one dimension the whole history of an automaton is a picture.</>,
          <>A few answers in a table give patterns that range from plain stripes to ones undecided for thousands of steps.</>,
          <>Cells with a short reach can vote well, but never perfectly.</>,
        ]}
      >
        <ModuleLink href="/cellular-automata/order-chaos-and-the-edge">Order, Chaos and the Edge</ModuleLink> and <ModuleLink href="/fractals/cellular-automata">Cellular Automata and Fractals</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
